" test/unit.vim -- network-free unit tests for the Tokuly Vim script SDK.
"
" Run: vim -Nu NONE -n --not-a-term -S test/unit.vim
" Results go to $TOKULY_VIM_TEST_OUT (one line per assertion) and the
" summary line 'TOKULY_UNIT pass=N fail=M' is the last line.

set nocompatible
let s:root = expand('<sfile>:p:h:h')
execute 'source ' . fnameescape(s:root . '/autoload/tokuly.vim')
execute 'source ' . fnameescape(s:root . '/autoload/tokuly/catalog.vim')

let s:pass = 0
let s:fail = 0
let s:lines = []

function! s:ok(name, cond) abort
  if a:cond
    let s:pass += 1
    call add(s:lines, 'ok ' . a:name)
  else
    let s:fail += 1
    call add(s:lines, 'FAIL ' . a:name)
  endif
endfunction

function! s:caught_error(code) abort
  " Whatever was thrown (a 'tokuly:<json>' String) -> error Dictionary.
  return tokuly#decode_error(v:exception)
endfunction

" Build a Connect envelope Blob: flags + u32 BE length + UTF-8 payload.
function! s:blob_concat(first, second) abort
  let l:out = 0z
  for l:byte in a:first
    call add(l:out, l:byte)
  endfor
  for l:byte in a:second
    call add(l:out, l:byte)
  endfor
  return l:out
endfunction

function! s:frame(flags, text) abort
  let l:tmp = tempname()
  call writefile([a:text], l:tmp, 'b')
  let l:payload = readblob(l:tmp)
  call delete(l:tmp)
  let l:n = len(l:payload)
  let l:blob = 0z
  call add(l:blob, a:flags)
  call add(l:blob, l:n / 16777216)
  call add(l:blob, (l:n / 65536) % 256)
  call add(l:blob, (l:n / 256) % 256)
  call add(l:blob, l:n % 256)
  return s:blob_concat(l:blob, l:payload)
endfunction

" --- client constructor -------------------------------------------------
try
  call tokuly#new({})
  call s:ok('new_requires_base_url', 0)
catch
  call s:ok('new_requires_base_url', s:caught_error(0).code ==# 'invalid_argument')
endtry
let s:client = tokuly#new({'base_url': 'https://api.example.test///', 'token': 'abc', 'client': 'unit'})
call s:ok('new_trims_slash', s:client.base_url ==# 'https://api.example.test')
call s:ok('new_keeps_token', s:client.token ==# 'abc')

" --- catalog coverage (generated, full API surface) -----------------------
" Expected counts come from sdk/catalog/rpcs.json (the source of truth),
" so the next proto change does not require editing the SDK tests.
let s:catalog_doc = json_decode(join(readfile(s:root . '/../catalog/rpcs.json'), "\n"))
let s:expect_services = s:catalog_doc.serviceCount
let s:expect_methods = s:catalog_doc.methodCount
let s:expect_streaming = 0
for s:svc_entry in s:catalog_doc.services
  for s:method_entry in s:svc_entry.methods
    if s:method_entry.kind ==# 'server_streaming'
      let s:expect_streaming += 1
    endif
  endfor
endfor
call tokuly#ensure_catalog()
call s:ok('catalog_services_count', g:tokuly_service_count == s:expect_services)
call s:ok('catalog_methods_count', g:tokuly_method_count == s:expect_methods)
call s:ok('catalog_self_check', tokuly#catalog#self_check() == s:expect_methods)
let s:summary = tokuly#catalog#summary()
call s:ok('catalog_streaming_count', len(s:summary.streaming) == s:expect_streaming)
call s:ok('catalog_streaming_geo', index(s:summary.streaming,
      \ 'tokuly.geo.v1.LocationService/WatchFriendLocations') >= 0)
call s:ok('services_sorted_nonempty', len(tokuly#services()) == s:expect_services)

" --- describe / path / kind ----------------------------------------------
call s:ok('path_for', tokuly#path_for('tokuly.identity.v1.AuthService',
      \ 'GetAuthCapabilities') ==# '/tokuly.identity.v1.AuthService/GetAuthCapabilities')
call s:ok('kind_unary', tokuly#kind_for('tokuly.identity.v1.AuthService',
      \ 'CheckHandle') ==# 'unary')
call s:ok('kind_streaming', tokuly#is_streaming(
      \ 'tokuly.geo.v1.LocationService', 'WatchFriendLocations'))
call s:ok('not_streaming', !tokuly#is_streaming(
      \ 'tokuly.identity.v1.AuthService', 'CheckHandle'))
let s:info = tokuly#describe('tokuly.identity.v1.AuthService', 'CheckHandle')
call s:ok('describe_types', s:info.request ==# 'tokuly.identity.v1.CheckHandleRequest'
      \ && s:info.response ==# 'tokuly.identity.v1.CheckHandleResponse')
try
  call tokuly#describe('tokuly.nope.v1.Nope', 'Nope')
  call s:ok('unknown_service_throws', 0)
catch
  call s:ok('unknown_service_throws', s:caught_error(0).code ==# 'unimplemented')
endtry
try
  call tokuly#describe('tokuly.identity.v1.AuthService', 'Nope')
  call s:ok('unknown_method_throws', 0)
catch
  call s:ok('unknown_method_throws', s:caught_error(0).code ==# 'unimplemented')
endtry

" --- headers / curl argv ---------------------------------------------------
let s:h = tokuly#request_headers(s:client, 0)
call s:ok('hdr_unary_content_type', s:h['Content-Type'] ==# 'application/json')
call s:ok('hdr_accept', s:h['Accept'] ==# 'application/json')
call s:ok('hdr_protocol_version', s:h['Connect-Protocol-Version'] ==# '1')
call s:ok('hdr_bearer', s:h['Authorization'] ==# 'Bearer abc')
call s:ok('hdr_client', s:h['X-Tokuly-Client'] ==# 'unit')
let s:hs = tokuly#request_headers(s:client, 1)
call s:ok('hdr_stream_content_type', s:hs['Content-Type'] ==# 'application/connect+json')
let s:notoken = tokuly#new({'base_url': 'https://x.test'})
call s:ok('hdr_no_auth_when_empty', !has_key(tokuly#request_headers(s:notoken, 0), 'Authorization'))
let s:provider = tokuly#new({'base_url': 'https://x.test', 'token': {-> 'dyn-token'}})
call s:ok('hdr_token_provider', tokuly#request_headers(s:provider, 0)['Authorization'] ==# 'Bearer dyn-token')
let s:built = tokuly#build_curl(s:client, 'tokuly.identity.v1.AuthService', 'CheckHandle', 0)
call s:ok('curl_url', s:built.url ==# 'https://api.example.test/tokuly.identity.v1.AuthService/CheckHandle')
call s:ok('curl_post', index(s:built.argv, 'POST') >= 0)
call s:ok('curl_has_auth_header', index(s:built.argv, 'Authorization: Bearer abc') >= 0)
let s:built_s = tokuly#build_curl(s:client, 'tokuly.geo.v1.LocationService', 'WatchFriendLocations', 1)
call s:ok('curl_stream_content_type', index(s:built_s.argv, 'Content-Type: application/connect+json') >= 0)

" --- unary response parsing -------------------------------------------------
call s:ok('parse_success', tokuly#parse_unary_response(200, {},
      \ '{"capabilities": {"passkeysAvailable": true}}').capabilities.passkeysAvailable == 1)
call s:ok('parse_empty', tokuly#parse_unary_response(200, {}, '') == {})
try
  call tokuly#parse_unary_response(429,
        \ {'content-type': 'application/json', 'x-tokuly-error': 'RATE_LIMITED'},
        \ '{"code": "resource_exhausted", "message": "too many handle checks", "details": [{"type": "x", "value": "RATE_LIMITED"}]}')
  call s:ok('parse_connect_error', 0)
catch
  let s:err = s:caught_error(0)
  call s:ok('parse_connect_error', s:err.code ==# 'resource_exhausted'
        \ && s:err.message ==# 'too many handle checks'
        \ && s:err.http_status == 429
        \ && s:err.reason ==# 'RATE_LIMITED'
        \ && len(s:err.details) == 1)
endtry
try
  call tokuly#parse_unary_response(502, {'content-type': 'text/plain'}, 'bad gateway')
  call s:ok('parse_gateway_error', 0)
catch
  let s:err = s:caught_error(0)
  call s:ok('parse_gateway_error', s:err.code ==# 'unavailable'
        \ && s:err.http_status == 502
        \ && s:err.raw_body ==# 'bad gateway')
endtry
call s:ok('status_to_code_401', tokuly#http_status_to_code(401) ==# 'unauthenticated')
call s:ok('error_message_format', tokuly#error_message(
      \ tokuly#make_error({'code': 'x', 'message': 'm', 'reason': 'R', 'http_status': 1}))
      \ ==# '[x] m (reason: R) [http 1]')
call s:ok('error_message_from_thrown_string', tokuly#error_message(
      \ tokuly#ethrow(tokuly#make_error({'code': 'y', 'message': 'n'})))
      \ ==# '[y] n')
call s:ok('is_tokuly_error_string', tokuly#is_tokuly_error(
      \ tokuly#ethrow(tokuly#make_error({'code': 'y', 'message': 'n'}))))

" --- response header parsing -------------------------------------------------
let s:raw = ['HTTP/1.1 429 Too Many Requests', 'Content-Type: application/json',
      \ 'X-Tokuly-Error: RATE_LIMITED', '', 'ignored']
let s:ph = tokuly#parse_response_headers(s:raw)
call s:ok('parse_headers_lower', s:ph['content-type'] ==# 'application/json'
      \ && s:ph['x-tokuly-error'] ==# 'RATE_LIMITED')
call s:ok('response_status_ok', tokuly#response_status(
      \ ['HTTP/1.1 200 OK', 'Content-Type: x']) == 200)
call s:ok('response_status_error', tokuly#response_status(
      \ ['HTTP/1.1 429 Too Many Requests']) == 429)
call s:ok('response_status_last_wins', tokuly#response_status(
      \ ['HTTP/1.1 200 Connection established', '',
      \  'HTTP/1.1 502 Bad Gateway']) == 502)
call s:ok('response_status_missing', tokuly#response_status([]) == 0)

" --- envelope decoding --------------------------------------------------------
let s:blob = s:blob_concat(s:blob_concat(
      \ s:frame(0, '{"location": {"userId": "user-1"}}'),
      \ s:frame(0, '{"location": {"userId": "user-2"}}')),
      \ s:frame(2, '{}'))
let s:dec = tokuly#decode_stream_blob(s:blob, 0)
call s:ok('stream_two_messages', len(s:dec.messages) == 2
      \ && s:dec.messages[0].location.userId ==# 'user-1'
      \ && s:dec.messages[1].location.userId ==# 'user-2')
call s:ok('stream_complete', s:dec.complete == 1 && empty(s:dec.error))

let s:blob_err = s:frame(2, '{"error": {"code": "permission_denied", "message": "location sharing is disabled"}}')
let s:dec_err = tokuly#decode_stream_blob(s:blob_err, 0)
call s:ok('stream_end_error', s:dec_err.error.code ==# 'permission_denied'
      \ && s:dec_err.error.message ==# 'location sharing is disabled')

let s:blob_meta = s:frame(2, '{"metadata": {"x-tokuly-error": ["RATE_LIMITED"]}, "error": {"code": "c", "message": "m"}}')
call s:ok('stream_end_reason', tokuly#decode_stream_blob(s:blob_meta, 0).error.reason ==# 'RATE_LIMITED')

" Multibyte payloads must survive decoding (no nr2char corruption).
let s:blob_mb = s:blob_concat(s:frame(0, '{"title": "勉強会"}'), s:frame(2, '{}'))
let s:dec_mb = tokuly#decode_stream_blob(s:blob_mb, 0)
call s:ok('stream_multibyte', s:dec_mb.messages[0].title ==# '勉強会')

" Incomplete trailing envelope stays unconsumed for the next poll.
let s:frame2 = s:frame(2, '{}')
let s:partial = s:blob_concat(s:frame(0, '{"a": 1}'), s:frame2[0:2])
let s:dec_p = tokuly#decode_stream_blob(s:partial, 0)
call s:ok('stream_partial', len(s:dec_p.messages) == 1 && s:dec_p.complete == 0
      \ && s:dec_p.offset == 13)
let s:rest = tokuly#decode_stream_blob(
      \ s:blob_concat(s:partial, s:frame2[3:]), s:dec_p.offset)
call s:ok('stream_resume', s:rest.complete == 1)

" File-backed decode path.
let s:tmp = tempname()
call writefile(s:blob, s:tmp, 'B')
let s:dec_f = tokuly#decode_stream_file(s:tmp)
call delete(s:tmp)
call s:ok('stream_file', len(s:dec_f.messages) == 2 && s:dec_f.complete == 1)

" --- summary -------------------------------------------------------------------
call add(s:lines, printf('TOKULY_UNIT pass=%d fail=%d', s:pass, s:fail))
call writefile(s:lines, $TOKULY_VIM_TEST_OUT)
if s:fail > 0
  cquit 1
endif
qa!
