VERSION 1.0 CLASS
BEGIN
  MultiUse = -1  'True
END
Attribute VB_Name = "TokulyConfig"
Attribute VB_GlobalNameSpace = False
Attribute VB_Creatable = False
Attribute VB_PredeclaredId = False
Attribute VB_Exposed = False
Option Explicit

' Tokuly SDK for VBA — client configuration (Tier 3 transport binding).
'
' No external references are required: everything below uses plain VBA types.
' Create with: Dim Cfg As New TokulyConfig : Cfg.Init "https://api.tokuly.example", "token"

Private pBaseUrl As String
Private pAccessToken As String
Private pTimeoutMs As Long
Private pClientPlatform As String

' Initialises the configuration. BaseUrl is required (trailing slash is trimmed).
' AccessToken / TimeoutMs / ClientPlatform are optional.
Public Sub Init(ByVal BaseUrl As String, _
                Optional ByVal AccessToken As String = "", _
                Optional ByVal TimeoutMs As Long = 30000, _
                Optional ByVal ClientPlatform As String = "vba")
    If Len(Trim$(BaseUrl)) = 0 Then Err.Raise 5, "TokulyConfig", "BaseUrl is required."
    pBaseUrl = Trim$(BaseUrl)
    Do While Right$(pBaseUrl, 1) = "/"
        pBaseUrl = Left$(pBaseUrl, Len(pBaseUrl) - 1)
    Loop
    pAccessToken = AccessToken
    If TimeoutMs > 0 Then
        pTimeoutMs = TimeoutMs
    Else
        pTimeoutMs = 30000
    End If
    pClientPlatform = ClientPlatform
End Sub

Public Property Get BaseUrl() As String
    BaseUrl = pBaseUrl
End Property

Public Property Let BaseUrl(ByVal Value As String)
    pBaseUrl = Value
End Property

Public Property Get AccessToken() As String
    AccessToken = pAccessToken
End Property

Public Property Let AccessToken(ByVal Value As String)
    pAccessToken = Value
End Property

' A plain string token. Rotation/refresh is the caller's job (see README).
Public Property Get TimeoutMs() As Long
    TimeoutMs = pTimeoutMs
End Property

Public Property Let TimeoutMs(ByVal Value As Long)
    pTimeoutMs = Value
End Property

' Sent as x-tokuly-client, e.g. "vba/excel-16".
Public Property Get ClientPlatform() As String
    ClientPlatform = pClientPlatform
End Property

Public Property Let ClientPlatform(ByVal Value As String)
    pClientPlatform = Value
End Property

Public Function HasAccessToken() As Boolean
    HasAccessToken = (Len(pAccessToken) > 0)
End Function
