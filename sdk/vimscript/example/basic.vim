" example/basic.vim -- minimal Tokuly Vim script SDK example.
"
" Run headlessly against a local mock (see test/contract.py), or point the
" base URL at a real Tokuly endpoint:
"   vim -Nu NONE --not-a-term -S example/basic.vim

set nocompatible
let s:dir = expand('<sfile>:p:h:h')
execute 'set runtimepath+=' . fnameescape(s:dir)
execute 'source ' . fnameescape(s:dir . '/autoload/tokuly.vim')

let s:client = tokuly#new({
      \ 'base_url': get(g:, 'tokuly_base_url', 'https://api.tokuly.example'),
      \ 'token': get(g:, 'tokuly_token', ''),
      \ 'client': 'vimscript-example',
      \ })

" Every RPC is reachable through the generic call; request/response bodies
" are protoJSON Dictionaries with lowerCamelCase field names.
try
  let s:caps = tokuly#call(s:client,
        \ 'tokuly.identity.v1.AuthService', 'GetAuthCapabilities', {})
  echo 'capabilities: ' . json_encode(s:caps)
catch
  echoerr 'call failed: ' . tokuly#error_message(v:exception)
endtry

try
  let s:resp = tokuly#call(s:client,
        \ 'tokuly.identity.v1.AuthService', 'CheckHandle', {'handle': 'alice'})
  echo 'checkHandle: ' . json_encode(s:resp)
catch
  echoerr 'call failed: ' . tokuly#error_message(v:exception)
endtry
