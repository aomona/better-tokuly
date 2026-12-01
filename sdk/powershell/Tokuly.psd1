@{
  RootModule        = 'Tokuly.psm1'
  ModuleVersion     = '0.1.0'
  GUID              = 'b3f2c1a4-7e5d-4a8b-9c0d-1e2f3a4b5c6d'
  Author            = 'Tokuly'
  Description       = 'Tokuly API client for PowerShell (Connect JSON transport, 123 services / 1156 RPCs).'
  PowerShellVersion = '7.0'
  FunctionsToExport = @(
    'New-TokulyClient',
    'Invoke-TokulyRpc',
    'New-TokulyServiceClient',
    'Get-TokulyService',
    'Get-TokulyRpc',
    'Invoke-Tokuly*'
  )
  CmdletsToExport   = @()
  VariablesToExport = @()
  AliasesToExport   = @()
  PrivateData       = @{
    PSData = @{
      Tags         = @('Tokuly', 'Connect', 'API', 'SDK')
      ProjectUri   = 'https://github.com/tokuly/tokuly'
      LicenseUri   = 'https://github.com/tokuly/tokuly/blob/main/LICENSE'
      ReleaseNotes = 'Tier 2 generated dynamic SDK: full RPC coverage over Connect JSON.'
    }
  }
}
