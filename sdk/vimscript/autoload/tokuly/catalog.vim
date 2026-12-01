" tokuly/catalog.vim -- generated-catalog queries for the Tokuly SDK.
"
" The data itself lives in generated/catalog.vim (from sdk/catalog/rpcs.json);
" these helpers answer coverage questions over it.

" {'services': N, 'methods': M, 'streaming': [...], 'sha256': '...'}
function! tokuly#catalog#summary() abort
  call tokuly#ensure_catalog()
  let l:streaming = []
  for l:svc in sort(keys(g:tokuly_catalog))
    for [l:method, l:info] in items(g:tokuly_catalog[l:svc])
      if get(l:info, 'kind', '') ==# 'server_streaming'
        call add(l:streaming, l:svc . '/' . l:method)
      endif
    endfor
  endfor
  return {
        \ 'services': g:tokuly_service_count,
        \ 'methods': g:tokuly_method_count,
        \ 'streaming': sort(l:streaming),
        \ 'sha256': g:tokuly_descriptor_sha256,
        \ }
endfunction

" True when every catalog entry resolves through tokuly#describe().
function! tokuly#catalog#self_check() abort
  call tokuly#ensure_catalog()
  let l:count = 0
  for l:svc in keys(g:tokuly_catalog)
    for l:method in keys(g:tokuly_catalog[l:svc])
      call tokuly#describe(l:svc, l:method)
      let l:count += 1
    endfor
  endfor
  return l:count
endfunction
