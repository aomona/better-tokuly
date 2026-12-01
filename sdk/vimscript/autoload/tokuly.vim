" tokuly.vim -- Tokuly Connect+protoJSON client for Vim script (Tier 3).
"
" Transport: POST {baseUrl}/{service}/{Method} with Connect JSON, executed
" through curl(1). Unary calls send 'application/json'; server-streaming
" calls send 'application/connect+json' and decode Connect envelope framing
" (5-byte header: flags + big-endian length) from the response file with
" readblob(), so binary framing never passes through NUL-unsafe Strings.
"
" Error model: failures are thrown as 'tokuly:<json>' Strings (Vim cannot
" throw Dictionaries), decoded with tokuly#decode_error() and mirrored in
" g:tokuly_last_error. Connect code/message/details, response headers,
" x-tokuly-error reason, and raw bodies all survive the throw.

let s:connect_version = '1'
let s:unary_content_type = 'application/json'
let s:stream_content_type = 'application/connect+json'
let s:root = expand('<sfile>:p:h:h')
let s:async_state = {}
let s:async_seq = 0
let s:streams = {}
let s:stream_seq = 0

" ---------------------------------------------------------------------------
" Client constructor
" ---------------------------------------------------------------------------

" Create a client dict. Recognized options (all optional except base_url):
"   base_url      API origin, e.g. 'https://api.tokuly.example'
"   token         Bearer token String, or a Funcref returning one per call
"   client        value sent as the 'x-tokuly-client' header
"   timeout       seconds for curl --max-time (0 disables, the default)
"   curl          curl executable path (default 'curl')
"   extra_headers extra Dictionary of request headers
function! tokuly#new(opts) abort
  let l:opts = type(a:opts) == type({}) ? a:opts : {}
  let l:client = {
        \ 'base_url': s:trim_slash(get(l:opts, 'base_url', '')),
        \ 'token': get(l:opts, 'token', ''),
        \ 'client': get(l:opts, 'client', ''),
        \ 'timeout': get(l:opts, 'timeout', 0),
        \ 'curl': get(l:opts, 'curl', 'curl'),
        \ 'extra_headers': get(l:opts, 'extra_headers', {}),
        \ }
  if empty(l:client.base_url)
    throw tokuly#ethrow(tokuly#make_error({'code': 'invalid_argument',
          \ 'message': 'tokuly#new: base_url is required'}))
  endif
  return l:client
endfunction

function! s:trim_slash(url) abort
  return substitute(a:url, '/\+$', '', '')
endfunction

function! s:resolve_token(client) abort
  let l:Token = a:client.token
  if type(l:Token) == type(function('tr'))
    return call(l:Token, [])
  endif
  return l:Token
endfunction

" ---------------------------------------------------------------------------
" Catalog (generated from sdk/catalog/rpcs.json -- full API coverage)
" ---------------------------------------------------------------------------

function! tokuly#ensure_catalog() abort
  if exists('g:tokuly_catalog')
    return 1
  endif
  " g:tokuly_root lets embedders/exotic layouts override the location.
  let l:roots = []
  if exists('g:tokuly_root') && !empty(g:tokuly_root)
    call add(l:roots, g:tokuly_root)
  endif
  if exists('s:root') && !empty(s:root)
    call add(l:roots, s:root)
  endif
  for l:root in l:roots
    let l:path = l:root . '/generated/catalog.vim'
    if filereadable(l:path)
      execute 'source ' . fnameescape(l:path)
      return 1
    endif
  endfor
  throw tokuly#ethrow(tokuly#make_error({'code': 'internal',
        \ 'message': 'tokuly catalog not found under: ' . join(l:roots, ', ')}))
endfunction

" List every known fully-qualified service name.
function! tokuly#services() abort
  call tokuly#ensure_catalog()
  return sort(keys(g:tokuly_catalog))
endfunction

" List every RPC name of a service.
function! tokuly#methods(service) abort
  return keys(tokuly#describe_service(a:service))
endfunction

function! tokuly#describe_service(service) abort
  call tokuly#ensure_catalog()
  if !has_key(g:tokuly_catalog, a:service)
    throw tokuly#ethrow(tokuly#make_error({'code': 'unimplemented',
          \ 'message': 'unknown Tokuly service: ' . a:service}))
  endif
  return g:tokuly_catalog[a:service]
endfunction

" Metadata dict for one RPC: path/kind/request/response (+service/method).
function! tokuly#describe(service, method) abort
  let l:methods = tokuly#describe_service(a:service)
  if !has_key(l:methods, a:method)
    throw tokuly#ethrow(tokuly#make_error({'code': 'unimplemented',
          \ 'message': 'unknown Tokuly RPC: ' . a:service . '/' . a:method}))
  endif
  let l:info = copy(l:methods[a:method])
  let l:info.service = a:service
  let l:info.method = a:method
  return l:info
endfunction

function! tokuly#path_for(service, method) abort
  return tokuly#describe(a:service, a:method).path
endfunction

function! tokuly#kind_for(service, method) abort
  return tokuly#describe(a:service, a:method).kind
endfunction

" True when the RPC is server-streaming.
function! tokuly#is_streaming(service, method) abort
  return tokuly#kind_for(a:service, a:method) ==# 'server_streaming'
endfunction

" ---------------------------------------------------------------------------
" Errors: Vim only allows throwing Strings (or Numbers), so failures are
" thrown as 'tokuly:<json>' Strings and decoded back with
" tokuly#decode_error(). The JSON body is the same Dictionary shape that
" tokuly#make_error() builds, so code/message/details/headers/reason and
" the raw body all survive the throw. Every raise also records the error
" in g:tokuly_last_error for catchers that only match on the prefix.
" Async callbacks (on_error) receive the Dictionary directly.
" ---------------------------------------------------------------------------

" Shape: {'tokuly_error': 1, 'http_status': N, 'code': '...',
"         'message': '...', 'details': [...], 'headers': {...},
"         'reason': '<x-tokuly-error>', 'raw_body': '...'}
function! tokuly#make_error(opts) abort
  let l:opts = type(a:opts) == type({}) ? a:opts : {'message': string(a:opts)}
  return {
        \ 'tokuly_error': 1,
        \ 'http_status': get(l:opts, 'http_status', 0),
        \ 'code': get(l:opts, 'code', 'unknown'),
        \ 'message': get(l:opts, 'message', ''),
        \ 'details': get(l:opts, 'details', []),
        \ 'headers': get(l:opts, 'headers', {}),
        \ 'reason': get(l:opts, 'reason', ''),
        \ 'raw_body': get(l:opts, 'raw_body', ''),
        \ }
endfunction

function! tokuly#is_tokuly_error(value) abort
  if type(a:value) == type({})
    return get(a:value, 'tokuly_error', 0) == 1
  endif
  return type(a:value) == type('') && a:value[:6] ==# 'tokuly:'
endfunction

" Record a:err in g:tokuly_last_error and return the throwable String form.
function! tokuly#ethrow(err) abort
  let g:tokuly_last_error = a:err
  return 'tokuly:' . json_encode(a:err)
endfunction

" Inverse of the throw encoding: v:exception (or any value) -> error Dict.
function! tokuly#decode_error(exc) abort
  if type(a:exc) == type({})
    if has_key(a:exc, 'tokuly_error')
      return a:exc
    endif
    return tokuly#make_error({'code': 'unknown', 'message': string(a:exc)})
  endif
  if type(a:exc) == type('') && a:exc[:6] ==# 'tokuly:'
    try
      let l:err = json_decode(a:exc[7:])
      if tokuly#is_tokuly_error(l:err)
        return l:err
      endif
    catch
    endtry
    return tokuly#make_error({'code': 'unknown', 'message': a:exc})
  endif
  return tokuly#make_error({'code': 'unknown',
        \ 'message': type(a:exc) == type('') ? a:exc : string(a:exc)})
endfunction

function! tokuly#error_message(err) abort
  let l:e = tokuly#is_tokuly_error(a:err) ? tokuly#decode_error(a:err) : a:err
  if tokuly#is_tokuly_error(l:e)
    let l:text = printf('[%s] %s', l:e.code, l:e.message)
    if !empty(l:e.reason)
      let l:text .= ' (reason: ' . l:e.reason . ')'
    endif
    if l:e.http_status
      let l:text .= ' [http ' . l:e.http_status . ']'
    endif
    return l:text
  endif
  return string(a:err)
endfunction

" Map an HTTP status to the closest Connect code for non-JSON bodies.
function! tokuly#http_status_to_code(status) abort
  if a:status == 400 | return 'invalid_argument' | endif
  if a:status == 401 | return 'unauthenticated' | endif
  if a:status == 403 | return 'permission_denied' | endif
  if a:status == 404 | return 'not_found' | endif
  if a:status == 409 | return 'already_exists' | endif
  if a:status == 429 | return 'resource_exhausted' | endif
  if a:status == 499 | return 'cancelled' | endif
  if a:status == 501 | return 'unimplemented' | endif
  if a:status == 503 | return 'unavailable' | endif
  if a:status == 504 | return 'deadline_exceeded' | endif
  if a:status == 502 | return 'unavailable' | endif
  return 'unknown'
endfunction

" ---------------------------------------------------------------------------
" Request building
" ---------------------------------------------------------------------------

" Headers for one call. Keys use the canonical casing curl sends.
function! tokuly#request_headers(client, streaming) abort
  let l:ctype = a:streaming ? s:stream_content_type : s:unary_content_type
  let l:headers = {
        \ 'Content-Type': l:ctype,
        \ 'Accept': l:ctype,
        \ 'Connect-Protocol-Version': s:connect_version,
        \ }
  let l:token = s:resolve_token(a:client)
  if !empty(l:token)
    let l:headers.Authorization = 'Bearer ' . l:token
  endif
  if !empty(a:client.client)
    let l:headers['X-Tokuly-Client'] = a:client.client
  endif
  for [l:name, l:value] in items(a:client.extra_headers)
    let l:headers[l:name] = l:value
  endfor
  return l:headers
endfunction

" argv list for curl (no shell involved for job_start()).
" Returns {'argv': [...], 'url': '...', 'streaming': 0/1}.
function! tokuly#build_curl(client, service, method, streaming) abort
  let l:info = tokuly#describe(a:service, a:method)
  let l:url = a:client.base_url . l:info.path
  let l:argv = [a:client.curl, '-s', '-X', 'POST', l:url]
  if has_key(a:client, 'timeout') && a:client.timeout > 0
    call add(l:argv, '--max-time')
    call add(l:argv, string(a:client.timeout))
  endif
  for [l:name, l:value] in items(tokuly#request_headers(a:client, a:streaming))
    call add(l:argv, '-H')
    call add(l:argv, l:name . ': ' . l:value)
  endfor
  return {'argv': l:argv, 'url': l:url, 'streaming': a:streaming}
endfunction

" ---------------------------------------------------------------------------
" Response parsing
" ---------------------------------------------------------------------------

" Parse dumped response headers into a lowercase-keyed Dictionary.
function! tokuly#parse_response_headers(lines) abort
  let l:headers = {}
  let l:in_block = 0
  for l:line in a:lines
    let l:stripped = substitute(l:line, '\r\?$', '', '')
    if l:stripped =~? '^HTTP/'
      let l:headers = {}
      let l:in_block = 1
    elseif l:in_block && l:stripped ==# ''
      let l:in_block = 0
    elseif l:in_block && l:stripped =~ ':'
      let l:pos = stridx(l:stripped, ':')
      let l:name = tolower(strpart(l:stripped, 0, l:pos))
      let l:value = substitute(strpart(l:stripped, l:pos + 1), '^\s*', '', '')
      let l:headers[l:name] = l:value
    endif
  endfor
  return l:headers
endfunction

" HTTP status from dumped response header lines (last HTTP/ block wins,
" e.g. after proxy CONNECT). Returns 0 when no status line is present.
function! tokuly#response_status(lines) abort
  let l:status = 0
  for l:line in a:lines
    let l:stripped = substitute(l:line, '\r\?$', '', '')
    let l:match = matchlist(l:stripped, '^HTTP/\S\+\s\+\(\d\d\d\)\>')
    if !empty(l:match)
      let l:status = str2nr(l:match[1])
    endif
  endfor
  return l:status
endfunction

" Decode a unary response. Returns the protoJSON Dictionary; throws a
" tokuly error Dictionary (Connect code/message/details + x-tokuly-error
" reason + raw body) for HTTP errors or undecodable bodies.
function! tokuly#parse_unary_response(status, headers, text) abort
  if a:status >= 200 && a:status < 300
    if a:text =~ '^\s*$'
      return {}
    endif
    try
      let l:body = json_decode(a:text)
    catch
      throw tokuly#ethrow(tokuly#make_error({'http_status': a:status,
            \ 'code': 'internal',
            \ 'message': 'tokuly: could not decode JSON response: ' . v:exception,
            \ 'headers': a:headers, 'raw_body': a:text}))
    endtry
    if type(l:body) != type({})
      throw tokuly#ethrow(tokuly#make_error({'http_status': a:status,
            \ 'code': 'internal',
            \ 'message': 'tokuly: expected a JSON object response',
            \ 'headers': a:headers, 'raw_body': a:text}))
    endif
    return l:body
  endif
  throw tokuly#ethrow(tokuly#parse_error_body(a:status, a:headers, a:text))
endfunction

" Build (but do not throw) the error Dictionary for a failed response.
function! tokuly#parse_error_body(status, headers, text) abort
  let l:reason = get(a:headers, 'x-tokuly-error', '')
  try
    let l:body = json_decode(a:text)
  catch
    let l:body = {}
  endtry
  if type(l:body) == type({}) && has_key(l:body, 'code')
    return tokuly#make_error({
          \ 'http_status': a:status,
          \ 'code': get(l:body, 'code', 'unknown'),
          \ 'message': get(l:body, 'message', ''),
          \ 'details': get(l:body, 'details', []),
          \ 'headers': a:headers,
          \ 'reason': l:reason,
          \ 'raw_body': a:text,
          \ })
  endif
  return tokuly#make_error({
        \ 'http_status': a:status,
        \ 'code': tokuly#http_status_to_code(a:status),
        \ 'message': empty(a:text) ? ('HTTP ' . a:status) : a:text,
        \ 'headers': a:headers,
        \ 'reason': l:reason,
        \ 'raw_body': a:text,
        \ })
endfunction

" ---------------------------------------------------------------------------
" Connect envelope framing (server streaming over connect+json)
" ---------------------------------------------------------------------------

" Decode envelopes from a Blob starting at byte offset a:offset.
" Returns {'messages': [...], 'end': {...}, 'error': {...}, 'offset': N,
"          'complete': 0/1}. Incomplete trailing bytes stay unconsumed.
function! tokuly#decode_stream_blob(blob, offset) abort
  let l:result = {'messages': [], 'end': {}, 'error': {}, 'offset': a:offset, 'complete': 0}
  let l:pos = a:offset
  let l:total = len(a:blob)
  while l:pos + 5 <= l:total
    let l:flags = a:blob[l:pos]
    let l:mlen = a:blob[l:pos + 1] * 16777216
          \ + a:blob[l:pos + 2] * 65536
          \ + a:blob[l:pos + 3] * 256
          \ + a:blob[l:pos + 4]
    if l:pos + 5 + l:mlen > l:total
      break
    endif
    let l:payload = s:decode_payload(a:blob[l:pos+5:l:pos+4+l:mlen])
    let l:pos = l:pos + 5 + l:mlen
    if l:flags == 0
      call add(l:result.messages, l:payload)
    elseif l:flags == 2
      let l:result.end = type(l:payload) == type({}) ? l:payload : {'value': l:payload}
      let l:result.complete = 1
      let l:err = get(l:result.end, 'error', {})
      if type(l:err) == type({}) && !empty(get(l:err, 'code', ''))
        let l:meta = get(l:result.end, 'metadata', {})
        let l:reason = ''
        if type(l:meta) == type({})
          for [l:k, l:v] in items(l:meta)
            if l:k ==? 'x-tokuly-error'
              let l:reason = type(l:v) == type([]) ? get(l:v, 0, '') : l:v
            endif
          endfor
        endif
        let l:result.error = tokuly#make_error({
              \ 'http_status': 200,
              \ 'code': get(l:err, 'code', 'unknown'),
              \ 'message': get(l:err, 'message', ''),
              \ 'details': get(l:err, 'details', []),
              \ 'headers': type(l:meta) == type({}) ? l:meta : {},
              \ 'reason': l:reason,
              \ })
      endif
      break
    else
      throw tokuly#ethrow(tokuly#make_error({'code': 'internal',
            \ 'message': 'tokuly: unsupported Connect envelope flags: ' . l:flags}))
    endif
  endwhile
  let l:result.offset = l:pos
  return l:result
endfunction

" Decode every envelope in the response file at a:fname.
function! tokuly#decode_stream_file(fname) abort
  if !filereadable(a:fname)
    throw tokuly#ethrow(tokuly#make_error({'code': 'internal',
          \ 'message': 'tokuly: missing stream response file: ' . a:fname}))
  endif
  return tokuly#decode_stream_blob(readblob(a:fname), 0)
endfunction

" json_decode() wrapper that keeps undecodable payloads as tokuly errors.
function! s:decode_payload(slice) abort
  try
    return json_decode(s:blob_to_text(a:slice))
  catch
    throw tokuly#ethrow(tokuly#make_error({'code': 'internal',
          \ 'message': 'tokuly: could not decode stream payload: ' . v:exception}))
  endtry
endfunction

" Blob slice -> String without routing bytes through nr2char(), so UTF-8
" payloads (e.g. multibyte JSON strings) survive intact.
function! s:blob_to_text(slice) abort
  if len(a:slice) == 0
    return ''
  endif
  let l:tmp = tempname()
  try
    call writefile(a:slice, l:tmp, 'B')
    return join(readfile(l:tmp), "\n")
  finally
    if filereadable(l:tmp)
      call delete(l:tmp)
    endif
  endtry
endfunction

" ---------------------------------------------------------------------------
" Synchronous calls (curl through system())
" ---------------------------------------------------------------------------

function! s:shell_join(argv) abort
  return join(map(copy(a:argv), 'shellescape(v:val)'), ' ')
endfunction

" Run curl synchronously.
" Returns [http_status, headers_dict, body_text, respfile, garbage], where
" respfile still exists (the caller decodes it, e.g. envelope framing) and
" garbage lists the other temp files. Call s:cleanup_files() when done.
function! s:run_sync(client, service, method, body, streaming) abort
  if type(a:body) != type({})
    throw tokuly#ethrow(tokuly#make_error({'code': 'invalid_argument',
          \ 'message': 'tokuly: request body must be a Dictionary (protoJSON object)'}))
  endif
  let l:built = tokuly#build_curl(a:client, a:service, a:method, a:streaming)
  let l:bodyfile = tempname()
  let l:headfile = tempname()
  let l:respfile = tempname()
  let l:errfile = tempname()
  call writefile([json_encode(a:body)], l:bodyfile)
  let l:argv = copy(l:built.argv)
  call extend(l:argv, ['--data-binary', '@' . l:bodyfile,
        \ '-D', l:headfile, '-o', l:respfile, '-w', '%{http_code}'])
  let l:out = system(s:shell_join(l:argv) . ' 2>' . shellescape(l:errfile))
  let l:failed = v:shell_error != 0 && !filereadable(l:respfile)
  let l:status = str2nr(matchstr(substitute(l:out, '\s\+$', '', ''), '\d\+$'))
  let l:headers = filereadable(l:headfile)
        \ ? tokuly#parse_response_headers(readfile(l:headfile)) : {}
  let l:text = filereadable(l:respfile) ? join(readfile(l:respfile), "\n") : ''
  if l:failed
    let l:detail = filereadable(l:errfile) ? join(readfile(l:errfile), ' ') : ''
    call s:cleanup_files([l:bodyfile, l:headfile, l:respfile, l:errfile])
    throw tokuly#ethrow(tokuly#make_error({'code': 'unavailable',
          \ 'message': 'tokuly: curl failed: ' . l:detail,
          \ 'raw_body': l:out}))
  endif
  return [l:status, l:headers, l:text, l:respfile,
        \ [l:bodyfile, l:headfile, l:errfile]]
endfunction

function! s:cleanup_files(files) abort
  for l:file in a:files
    if !empty(l:file) && filereadable(l:file)
      call delete(l:file)
    endif
  endfor
endfunction

" Unary RPC, synchronous. Returns the decoded protoJSON response Dictionary.
function! tokuly#call(client, service, method, body) abort
  if tokuly#kind_for(a:service, a:method) !=# 'unary'
    throw tokuly#ethrow(tokuly#make_error({'code': 'unimplemented',
          \ 'message': 'tokuly: ' . a:service . '/' . a:method .
          \ ' is streaming; use tokuly#collect_stream() or tokuly#stream_async()'}))
  endif
  let [l:status, l:headers, l:text, l:respfile, l:garbage] =
        \ s:run_sync(a:client, a:service, a:method, a:body, 0)
  call s:cleanup_files([l:respfile] + l:garbage)
  return tokuly#parse_unary_response(l:status, l:headers, l:text)
endfunction

" Server-streaming RPC, synchronous: collects every data frame, then either
" returns {'messages': [...], 'trailers': {...}} or throws the end-frame
" error (Connect code/message preserved).
function! tokuly#collect_stream(client, service, method, body) abort
  if tokuly#kind_for(a:service, a:method) ==# 'unary'
    throw tokuly#ethrow(tokuly#make_error({'code': 'invalid_argument',
          \ 'message': 'tokuly: ' . a:service . '/' . a:method .
          \ ' is unary; use tokuly#call()'}))
  endif
  let [l:status, l:headers, l:text, l:respfile, l:garbage] =
        \ s:run_sync(a:client, a:service, a:method, a:body, 1)
  try
    if l:status < 200 || l:status >= 300
      throw tokuly#ethrow(tokuly#parse_error_body(l:status, l:headers, l:text))
    endif
    let l:decoded = tokuly#decode_stream_file(l:respfile)
    if !empty(l:decoded.error)
      throw tokuly#ethrow(l:decoded.error)
    endif
    return {'messages': l:decoded.messages, 'trailers': l:decoded.end}
  finally
    call s:cleanup_files([l:respfile] + l:garbage)
  endtry
endfunction

" ---------------------------------------------------------------------------
" Asynchronous calls (job_start + optional timer polling for streams)
" ---------------------------------------------------------------------------

" Unary RPC, asynchronous. a:callbacks = {'on_ok': Funcref, 'on_error': Funcref}.
" Returns {'job': Job, 'key': number}. Callbacks receive (resp_or_err_dict).
function! tokuly#call_async(client, service, method, body, callbacks) abort
  if tokuly#kind_for(a:service, a:method) !=# 'unary'
    throw tokuly#ethrow(tokuly#make_error({'code': 'unimplemented',
          \ 'message': 'tokuly: streaming RPC needs tokuly#stream_async()'}))
  endif
  if type(a:body) != type({})
    throw tokuly#ethrow(tokuly#make_error({'code': 'invalid_argument',
          \ 'message': 'tokuly: request body must be a Dictionary (protoJSON object)'}))
  endif
  let l:built = tokuly#build_curl(a:client, a:service, a:method, 0)
  let l:state = {
        \ 'bodyfile': tempname(), 'headfile': tempname(),
        \ 'respfile': tempname(), 'errfile': tempname(),
        \ 'callbacks': a:callbacks,
        \ }
  call writefile([json_encode(a:body)], l:state.bodyfile)
  let l:argv = copy(l:built.argv)
  call extend(l:argv, ['--data-binary', '@' . l:state.bodyfile,
        \ '-D', l:state.headfile, '-o', l:state.respfile])
  let s:async_seq += 1
  let l:key = s:async_seq
  let s:async_state[l:key] = l:state
  " The HTTP status is read back from the curl header-dump file (never
  " from job stdout): exit_cb is not guaranteed to run after out_cb.
  let l:job = job_start(l:argv, {
        \ 'out_io': 'null',
        \ 'err_io': 'file', 'err_name': l:state.errfile,
        \ 'exit_cb': function('s:on_async_exit', [l:key]),
        \ })
  let l:state.job = l:job
  return {'job': l:job, 'key': l:key}
endfunction

function! s:on_async_exit(key, job, status) abort
  if !has_key(s:async_state, a:key)
    return
  endif
  let l:state = remove(s:async_state, a:key)
  let l:callbacks = get(l:state, 'callbacks', {})
  try
    let l:head = filereadable(l:state.headfile) ? readfile(l:state.headfile) : []
    let l:code = tokuly#response_status(l:head)
    let l:headers = tokuly#parse_response_headers(l:head)
    let l:text = filereadable(l:state.respfile)
          \ ? join(readfile(l:state.respfile), "\n") : ''
    if l:code == 0
      let l:detail = filereadable(l:state.errfile)
            \ ? join(readfile(l:state.errfile), ' ') : ''
      throw tokuly#ethrow(tokuly#make_error({'code': 'unavailable',
            \ 'message': 'tokuly: curl failed: ' . l:detail,
            \ 'raw_body': l:text}))
    endif
    let l:resp = tokuly#parse_unary_response(l:code, l:headers, l:text)
    if has_key(l:callbacks, 'on_ok')
      let l:OnOk = l:callbacks.on_ok
      call l:OnOk(l:resp)
    endif
  catch
    if has_key(l:callbacks, 'on_error')
      let l:OnError = l:callbacks.on_error
      call l:OnError(s:thrown_error())
    endif
  finally
    for l:file in [l:state.bodyfile, l:state.headfile, l:state.respfile, l:state.errfile]
      if filereadable(l:file)
        call delete(l:file)
      endif
    endfor
  endtry
endfunction

" Normalize whatever was thrown into a tokuly error Dictionary.
function! s:thrown_error() abort
  return tokuly#decode_error(v:exception)
endfunction

" Server-streaming RPC, asynchronous with incremental delivery.
" a:callbacks = {'on_message': Funcref(msg), 'on_error': Funcref(err),
"                'on_done': Funcref(trailers)}. on_message fires per data
" frame as it arrives (timer-polled from the curl response file).
" Returns a handle; pass it to tokuly#stream_cancel() to abort.
function! tokuly#stream_async(client, service, method, body, callbacks) abort
  if tokuly#kind_for(a:service, a:method) ==# 'unary'
    throw tokuly#ethrow(tokuly#make_error({'code': 'invalid_argument',
          \ 'message': 'tokuly: unary RPC needs tokuly#call_async()'}))
  endif
  if type(a:body) != type({})
    throw tokuly#ethrow(tokuly#make_error({'code': 'invalid_argument',
          \ 'message': 'tokuly: request body must be a Dictionary (protoJSON object)'}))
  endif
  let l:built = tokuly#build_curl(a:client, a:service, a:method, 1)
  let l:state = {
        \ 'bodyfile': tempname(), 'headfile': tempname(),
        \ 'respfile': tempname(),
        \ 'callbacks': a:callbacks, 'offset': 0, 'seen': 0, 'done': 0,
        \ }
  call writefile([json_encode(a:body)], l:state.bodyfile)
  let l:argv = copy(l:built.argv)
  call extend(l:argv, ['--no-buffer', '--data-binary', '@' . l:state.bodyfile,
        \ '-D', l:state.headfile, '-o', l:state.respfile, '-w', '%{http_code}'])
  let s:stream_seq += 1
  let l:key = s:stream_seq
  let s:streams[l:key] = l:state
  let l:job = job_start(l:argv, {
        \ 'exit_cb': function('s:on_stream_exit', [l:key]),
        \ })
  let l:state.job = l:job
  let l:state.out = ''
  let l:state.timer = timer_start(50,
        \ function('s:on_stream_tick', [l:key]), {'repeat': -1})
  return {'key': l:key, 'job': l:job}
endfunction

function! s:on_stream_tick(key, timer) abort
  if !has_key(s:streams, a:key)
    call timer_stop(a:timer)
    return
  endif
  call s:pump_stream(a:key, 0)
endfunction

" Decode newly arrived envelopes and fire on_message per data frame.
" When final is set, finish the stream (end frame or job exit).
function! s:pump_stream(key, final) abort
  if !has_key(s:streams, a:key)
    return
  endif
  let l:state = s:streams[a:key]
  if !filereadable(l:state.respfile)
    if a:final
      call s:finish_stream(a:key, {})
    endif
    return
  endif
  try
    let l:decoded = tokuly#decode_stream_blob(readblob(l:state.respfile), l:state.offset)
  catch
    call s:finish_stream(a:key, s:thrown_error())
    return
  endtry
  let l:state.offset = l:decoded.offset
  for l:msg in l:decoded.messages
    let l:state.seen += 1
    if has_key(l:state.callbacks, 'on_message')
      try
        let l:OnMessage = l:state.callbacks.on_message
        call l:OnMessage(l:msg)
      catch
      endtry
    endif
  endfor
  if !empty(l:decoded.error)
    call s:finish_stream(a:key, l:decoded.error)
  elseif l:decoded.complete || a:final
    call s:finish_stream(a:key, {})
  endif
endfunction

function! s:on_stream_exit(key, job, status) abort
  if !has_key(s:streams, a:key)
    return
  endif
  let l:head = filereadable(s:streams[a:key].headfile)
        \ ? readfile(s:streams[a:key].headfile) : []
  let l:code = tokuly#response_status(l:head)
  " An HTTP-level failure carries a plain Connect error, not envelopes.
  if l:code != 0 && (l:code < 200 || l:code >= 300)
    let l:text = filereadable(s:streams[a:key].respfile)
          \ ? join(readfile(s:streams[a:key].respfile), "\n") : ''
    call s:finish_stream(a:key, tokuly#parse_error_body(
          \ l:code, tokuly#parse_response_headers(l:head), l:text))
    return
  endif
  call s:pump_stream(a:key, 1)
  if has_key(s:streams, a:key)
    call s:finish_stream(a:key, {})
  endif
endfunction

function! s:finish_stream(key, err) abort
  if !has_key(s:streams, a:key)
    return
  endif
  let l:state = remove(s:streams, a:key)
  if has_key(l:state, 'timer')
    call timer_stop(l:state.timer)
  endif
  try
    if !empty(a:err)
      if has_key(l:state.callbacks, 'on_error')
        let l:OnError = l:state.callbacks.on_error
        call l:OnError(a:err)
      endif
    elseif has_key(l:state.callbacks, 'on_done')
      let l:OnDone = l:state.callbacks.on_done
      call l:OnDone({'messages': l:state.seen})
    endif
  finally
    for l:file in [l:state.bodyfile, l:state.headfile, l:state.respfile]
      if filereadable(l:file)
        call delete(l:file)
      endif
    endfor
  endtry
endfunction

" Abort an in-flight tokuly#stream_async() handle.
function! tokuly#stream_cancel(handle) abort
  let l:key = get(a:handle, 'key', -1)
  if has_key(s:streams, l:key)
    try
      call job_stop(get(s:streams[l:key], 'job', 0))
    catch
    endtry
    call s:finish_stream(l:key, tokuly#make_error(
          \ {'code': 'cancelled', 'message': 'tokuly: stream cancelled'}))
  endif
endfunction

" Handler for :TokulyCall service/Method [json-body].
function! tokuly#command(...) abort
  if a:0 < 1
    echoerr 'Usage: TokulyCall service/Method [json-body]'
    return
  endif
  let l:parts = split(a:1, '/')
  if len(l:parts) != 2
    echoerr 'TokulyCall: expected service/Method, got: ' . a:1
    return
  endif
  let l:body = a:0 >= 2 ? json_decode(join(a:000[1:], ' ')) : {}
  let l:client = tokuly#new({
        \ 'base_url': get(g:, 'tokuly_default_base_url', ''),
        \ 'token': get(g:, 'tokuly_default_token', ''),
        \ 'client': get(g:, 'tokuly_default_client', ''),
        \ 'curl': get(g:, 'tokuly_curl', 'curl'),
        \ })
  try
    if tokuly#is_streaming(l:parts[0], l:parts[1])
      echo json_encode(tokuly#collect_stream(l:client, l:parts[0], l:parts[1], l:body))
    else
      echo json_encode(tokuly#call(l:client, l:parts[0], l:parts[1], l:body))
    endif
  catch
    echoerr tokuly#error_message(s:thrown_error())
  endtry
endfunction
