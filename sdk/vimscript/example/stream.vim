" example/stream.vim -- server-streaming example (incremental delivery).
"
"   vim -Nu NONE --not-a-term -S example/stream.vim
"
" Collects the whole stream; for per-message callbacks see
" tokuly#stream_async() and the async section of the README.

set nocompatible
let s:dir = expand('<sfile>:p:h:h')
execute 'set runtimepath+=' . fnameescape(s:dir)
execute 'source ' . fnameescape(s:dir . '/autoload/tokuly.vim')

let s:client = tokuly#new({
      \ 'base_url': get(g:, 'tokuly_base_url', 'https://api.tokuly.example'),
      \ 'token': get(g:, 'tokuly_token', ''),
      \ 'client': 'vimscript-example',
      \ })

try
  let s:stream = tokuly#collect_stream(s:client,
        \ 'tokuly.geo.v1.LocationService', 'WatchFriendLocations', {})
  for s:msg in s:stream.messages
    echo 'location update: ' . json_encode(s:msg)
  endfor
  echo 'stream ended, messages: ' . len(s:stream.messages)
catch
  echoerr 'stream failed: ' . tokuly#error_message(v:exception)
endtry
