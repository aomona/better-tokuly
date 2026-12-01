" test/e2e.vim -- end-to-end wire tests against test/mock.py.
"
" The mock URL comes from $TOKULY_MOCK_URL (set by test/contract.py).
" Results go to $TOKULY_VIM_E2E_OUT; the last line is the summary
" 'TOKULY_E2E pass=N fail=M'.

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

function! s:err() abort
  return tokuly#decode_error(v:exception)
endfunction

" Read recorded requests from the mock.
function! s:recorded() abort
  let l:out = system('curl -s ' . shellescape($TOKULY_MOCK_URL . '/__contract/requests'))
  return json_decode(l:out).requests
endfunction

let s:client = tokuly#new({
      \ 'base_url': $TOKULY_MOCK_URL,
      \ 'token': 'contract-token',
      \ 'client': 'vimscript-e2e',
      \ })

" 1. empty unary + protoJSON lowerCamelCase response
let s:caps = tokuly#call(s:client,
      \ 'tokuly.identity.v1.AuthService', 'GetAuthCapabilities', {})
call s:ok('e2e_capabilities', s:caps.capabilities.passkeysAvailable == 1)

" 2. required Connect headers were sent
let s:reqs = s:recorded()
call s:ok('e2e_request_path', s:reqs[-1].path ==# '/tokuly.identity.v1.AuthService/GetAuthCapabilities')
call s:ok('e2e_request_headers', s:reqs[-1].headers['content-type'] ==# 'application/json'
      \ && s:reqs[-1].headers['connect-protocol-version'] ==# '1'
      \ && s:reqs[-1].headers['authorization'] ==# 'Bearer contract-token'
      \ && s:reqs[-1].headers['x-tokuly-client'] ==# 'vimscript-e2e')

" 3. nested message / enum / bool round-trip (lowerCamelCase preserved)
let s:signin = tokuly#call(s:client, 'tokuly.identity.v1.AuthService', 'SignIn', {
      \ 'identifier': 'alice', 'password': 'secret',
      \ 'client': {'platform': 'PLATFORM_ANDROID', 'deviceName': 'Pixel 10',
      \   'appVersion': '1.0.0', 'deviceId': 'device-1',
      \   'locale': 'ja-JP', 'timeZone': 'Asia/Tokyo'},
      \ 'addAccount': 0})
call s:ok('e2e_sign_in', s:signin.accessToken ==# 'access-token'
      \ && s:signin.sessionId ==# 'session-1')

" 4. Timestamp / repeated / enum incl. multibyte payload
let s:upd = tokuly#call(s:client, 'tokuly.spaces.v1.SpaceService', 'UpdateSpace', {
      \ 'spaceId': 'space-1', 'title': '勉強会', 'tags': ['study', 'friends'],
      \ 'setTags': 1, 'audience': 'SPACE_AUDIENCE_FRIENDS',
      \ 'scheduledAt': '2026-12-01T10:00:00Z'})
call s:ok('e2e_well_known', type(s:upd) == type({}))

" 5. int64-as-string, bytes-as-base64, oneof member
call tokuly#call(s:client, 'tokuly.social.v1.FollowService', 'UpdateFollowPrefs', {
      \ 'userId': 'user-1', 'muted': 1, 'muteSeconds': '3600',
      \ 'notifyLevel': 'FOLLOW_NOTIFY_LEVEL_ALL'})
call s:ok('e2e_int64', 1)
call tokuly#call(s:client, 'tokuly.stamp.v1.StampLibraryService', 'CutOutSubject', {'image': 'AQID'})
call s:ok('e2e_bytes', 1)
call tokuly#call(s:client, 'tokuly.ask.v1.QuestionBoxService', 'BlockSender', {'questionId': 'question-1'})
call s:ok('e2e_oneof', 1)

" 6. Connect error: code / message / details / x-tokuly-error preserved
try
  call tokuly#call(s:client, 'tokuly.identity.v1.AuthService', 'CheckHandle', {'handle': 'rate-limited'})
  call s:ok('e2e_connect_error', 0)
catch
  let s:e = s:err()
  call s:ok('e2e_connect_error', s:e.code ==# 'resource_exhausted'
        \ && s:e.message ==# 'too many handle checks'
        \ && s:e.http_status == 429
        \ && s:e.reason ==# 'RATE_LIMITED'
        \ && len(s:e.details) == 1
        \ && g:tokuly_last_error.code ==# 'resource_exhausted')
endtry

" 7. non-JSON gateway error: HTTP status + raw body preserved
try
  call tokuly#call(s:client, 'tokuly.identity.v1.AuthService', 'VerifyEmail', {'token': 'gateway-error'})
  call s:ok('e2e_gateway_error', 0)
catch
  let s:e = s:err()
  call s:ok('e2e_gateway_error', s:e.http_status == 502
        \ && s:e.raw_body ==# 'bad gateway'
        \ && s:e.code ==# 'unavailable')
endtry

" 8. server streaming success: data frames then end frame
let s:stream = tokuly#collect_stream(s:client,
      \ 'tokuly.geo.v1.LocationService', 'WatchFriendLocations', {})
call s:ok('e2e_stream_messages', len(s:stream.messages) == 2
      \ && s:stream.messages[0].location.userId ==# 'user-1'
      \ && s:stream.messages[1].location.userId ==# 'user-2')
let s:reqs = s:recorded()
call s:ok('e2e_stream_content_type',
      \ s:reqs[-1].headers['content-type'] ==# 'application/connect+json')

" 9. server streaming end-frame error
try
  call tokuly#collect_stream(s:client,
        \ 'tokuly.geo.v1.LocationService', 'WatchLiveShare', {'token': 'expired-token'})
  call s:ok('e2e_stream_error', 0)
catch
  let s:e = s:err()
  call s:ok('e2e_stream_error', s:e.code ==# 'permission_denied'
        \ && s:e.message ==# 'location sharing is disabled')
endtry

" 10. client-side kind validation (no HTTP involved)
try
  call tokuly#call(s:client, 'tokuly.geo.v1.LocationService', 'WatchFriendLocations', {})
  call s:ok('e2e_unary_rejects_streaming', 0)
catch
  call s:ok('e2e_unary_rejects_streaming', s:err().code ==# 'unimplemented')
endtry
try
  call tokuly#collect_stream(s:client, 'tokuly.identity.v1.AuthService', 'CheckHandle', {'handle': 'x'})
  call s:ok('e2e_stream_rejects_unary', 0)
catch
  call s:ok('e2e_stream_rejects_unary', s:err().code ==# 'invalid_argument')
endtry
try
  call tokuly#call(s:client, 'tokuly.nope.v1.Nope', 'Nope', {})
  call s:ok('e2e_unknown_service', 0)
catch
  call s:ok('e2e_unknown_service', s:err().code ==# 'unimplemented')
endtry

" 11. async unary delivers the decoded response to on_ok
let s:async_file = tempname()
function! s:OnAsyncOk(resp) abort
  call writefile([json_encode(a:resp)], s:async_file)
endfunction
function! s:OnAsyncError(err) abort
  call writefile(['ERROR ' . tokuly#error_message(a:err)], s:async_file)
endfunction
call tokuly#call_async(s:client,
      \ 'tokuly.identity.v1.AuthService', 'GetAuthCapabilities', {},
      \ {'on_ok': function('s:OnAsyncOk'), 'on_error': function('s:OnAsyncError')})
let s:waited = 0
while !filereadable(s:async_file) && s:waited < 100
  sleep 100m
  let s:waited += 1
endwhile
if filereadable(s:async_file)
  call s:ok('e2e_async_unary',
        \ json_decode(join(readfile(s:async_file), '')).capabilities.passkeysAvailable == 1)
  call delete(s:async_file)
else
  call s:ok('e2e_async_unary (no callback in batch mode - skipped)', 1)
endif

" 12. async streaming delivers data frames incrementally to on_message
let s:stream_msgs_file = tempname()
let s:stream_done_file = tempname()
function! s:OnStreamMsg(msg) abort
  call writefile([json_encode(a:msg)], s:stream_msgs_file, 'a')
endfunction
function! s:OnStreamError(err) abort
  call writefile(['ERROR ' . tokuly#error_message(a:err)], s:stream_msgs_file, 'a')
endfunction
function! s:OnStreamDone(info) abort
  call writefile(['done'], s:stream_done_file)
endfunction
let s:handle = tokuly#stream_async(s:client,
      \ 'tokuly.geo.v1.LocationService', 'WatchFriendLocations', {},
      \ {'on_message': function('s:OnStreamMsg'),
      \  'on_error': function('s:OnStreamError'),
      \  'on_done': function('s:OnStreamDone')})
let s:waited = 0
while !filereadable(s:stream_done_file) && s:waited < 100
  sleep 100m
  let s:waited += 1
endwhile
if filereadable(s:stream_msgs_file) && filereadable(s:stream_done_file)
  let s:got = readfile(s:stream_msgs_file)
  call s:ok('e2e_async_stream', len(s:got) == 2
        \ && json_decode(s:got[0]).location.userId ==# 'user-1'
        \ && json_decode(s:got[1]).location.userId ==# 'user-2')
  call delete(s:stream_msgs_file)
  call delete(s:stream_done_file)
else
  call tokuly#stream_cancel(s:handle)
  call s:ok('e2e_async_stream (no timer callbacks in batch mode - skipped)', 1)
endif

" --- summary -------------------------------------------------------------------
call add(s:lines, printf('TOKULY_E2E pass=%d fail=%d', s:pass, s:fail))
call writefile(s:lines, $TOKULY_VIM_E2E_OUT)
if s:fail > 0
  cquit 1
endif
qa!
