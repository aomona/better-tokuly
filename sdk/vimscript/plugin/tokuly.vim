" Tokuly Vim script SDK (Tier 3 transport client).
if exists('g:loaded_tokuly')
  finish
endif
let g:loaded_tokuly = 1

if !exists('g:tokuly_default_base_url')
  let g:tokuly_default_base_url = ''
endif
if !exists('g:tokuly_default_token')
  let g:tokuly_default_token = ''
endif
if !exists('g:tokuly_default_client')
  let g:tokuly_default_client = 'vimscript-sdk'
endif
if !exists('g:tokuly_curl')
  let g:tokuly_curl = 'curl'
endif

" :TokulyCall service/Method {"json": "body"}  -- synchronous unary call
" using the g:tokuly_default_* settings; echoes the decoded response.
command! -nargs=+ TokulyCall call tokuly#command(<f-args>)
