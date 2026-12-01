Attribute VB_Name = "TokulyExample"
Option Explicit

' Tokuly SDK for VBA — minimal example.
'
' Setup: in the VBA editor (Excel/Access/Word), File > Import File and import
'   src/TokulyConfig.cls, src/TokulyError.cls, src/TokulyClient.cls,
'   src/TokulyJson.bas, src/TokulyStream.bas, src/TokulyServices.bas,
'   plus the generated/TokulyCatalog*.bas and generated/TokulyMethods_*.bas
' files (or a subset — the catalog parts are only needed for TokulyCall and
' TokulyRpcKind; per-RPC wrappers work standalone with TokulyClient).
' No Tools > References entries are required (late-bound WinHTTP + Dictionary).
'
' Run TokulyExampleMain from the host (Developer > Macros, or Application.Run).

Public Sub TokulyExampleMain()
    Dim Cfg As New TokulyConfig
    ' Point at the Tokuly API (or a local Connect-JSON mock for dry runs).
    Cfg.Init "https://api.tokuly.example", "YOUR_ACCESS_TOKEN", 30000, "vba/example"

    Dim Client As New TokulyClient
    Client.Init Cfg

    On Error GoTo Failed

    ' 1) Empty unary request via the generated per-RPC wrapper (protoJSON in/out).
    Dim CapsJson As String
    CapsJson = Tokuly_Identity_AuthService_GetAuthCapabilities(Client, "{}")
    Debug.Print "capabilities: " & CapsJson

    ' 2) Unary RPC with a nested message / enum / lowerCamelCase fields.
    Dim SignInReq As String
    SignInReq = "{""identifier"":""alice"",""password"":""secret""," & _
        """client"":{""platform"":""PLATFORM_ANDROID"",""deviceName"":""Pixel 10""," & _
        """appVersion"":""1.0.0"",""deviceId"":""device-1"",""locale"":""ja-JP""," & _
        """timeZone"":""Asia/Tokyo""},""addAccount"":false}"
    Dim SignInResp As String
    SignInResp = Client.SendUnary("tokuly.identity.v1.AuthService", "SignIn", SignInReq)
    Dim Doc As Variant
    Set Doc = JsonParse(SignInResp)
    Debug.Print "accessToken: " & JsonGetString(Doc, "accessToken")

    ' 3) Late-bound call by runtime names (uses the generated catalog).
    Dim Kind As String
    Kind = TokulyRpcKind("tokuly.identity.v1.AuthService", "CheckHandle")
    Debug.Print "CheckHandle kind: " & Kind
    Dim HandleResp As Variant
    HandleResp = TokulyCall(Client, "tokuly.identity.v1.AuthService", _
        "CheckHandle", "{""handle"":""alice""}")
    Debug.Print "handle check: " & CStr(HandleResp)

    ' 4) Server-streaming RPC: returns a Collection of message JSON strings.
    Dim Locations As Collection, i As Long, Loc As Variant
    Set Locations = Tokuly_Geo_LocationService_WatchFriendLocations(Client, "{}")
    For i = 1 To Locations.Count
        Set Loc = JsonParse(CStr(Locations(i)))
        Debug.Print "stream msg " & CStr(i) & ": " & CStr(Locations(i))
    Next i

    Debug.Print "done. services=" & CStr(TokulyServiceCount()) _
        & " rpcs=" & CStr(TokulyRpcCount())
    Exit Sub

Failed:
    If Not Client.LastError Is Nothing Then
        Debug.Print "RPC failed: " & Client.LastError.Describe()
        Debug.Print "  http=" & CStr(Client.LastError.HttpStatus) _
            & " code=" & Client.LastError.Code _
            & " reason=" & Client.LastError.Reason
    Else
        Debug.Print "VBA error: " & Err.Description
    End If
End Sub

' Optional per-message callback for StreamCall's CallbackMacro parameter, e.g.
'   Set Msgs = Client.StreamCall("tokuly.geo.v1.LocationService", _
'       "WatchFriendLocations", "{}", "TokulyOnStreamMessage")
Public Sub TokulyOnStreamMessage(ByVal MessageJson As String, ByVal Index As Long)
    Debug.Print "callback msg " & CStr(Index) & ": " & MessageJson
End Sub
