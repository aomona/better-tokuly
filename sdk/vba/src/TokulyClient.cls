VERSION 1.0 CLASS
BEGIN
  MultiUse = -1  'True
END
Attribute VB_Name = "TokulyClient"
Attribute VB_GlobalNameSpace = False
Attribute VB_Creatable = False
Attribute VB_PredeclaredId = False
Attribute VB_Exposed = False
Option Explicit

' Tokuly SDK for VBA — Connect-JSON transport over WinHTTP (Tier 3 binding).
'
' Protocol: POST {baseUrl}/{fully.qualified.Service}/{Method} with
'   Content-Type: application/json, Accept: application/json,
'   Connect-Protocol-Version: 1, plus Authorization: Bearer <token> and
'   x-tokuly-client when configured. Bodies are protoJSON (lowerCamelCase
'   field names, enum strings, int64-as-string, bytes-as-base64, RFC 3339
'   timestamps) passed through as text — the server validates the schema.
'
' Requires Windows (WinHttp.WinHTTPRequest.5.1, late-bound; no references).
' Synchronous only: VBA/WinHTTP has no await. Server-streaming RPCs use
' Content-Type application/connect+json and the Connect envelope framing in
' TokulyStream; WinHTTP buffers the response, so StreamCall returns a
' Collection of message JSON strings once the server closes the stream (or
' optionally calls back per message via Application.Run).
'
' Error model: failed RPCs set LastError (a TokulyError preserving HTTP
' status, Connect code/message/details, x-tokuly-error reason and raw body)
' and ALSO raise Err.Number = TOKULY_ERROR_NUMBER so plain `On Error`
' handlers work.

Public Const TOKULY_ERROR_NUMBER As Long = vbObjectError + 61001
Public Const TOKULY_PROTOCOL_VERSION As String = "1"

Private pConfig As TokulyConfig
Private pLastError As TokulyError

Public Sub Init(ByVal Config As TokulyConfig)
    If Config Is Nothing Then Err.Raise 5, "TokulyClient", "Config is required."
    Set pConfig = Config
    Set pLastError = Nothing
End Sub

Public Property Get Config() As TokulyConfig
    Set Config = pConfig
End Property

Public Property Get LastError() As TokulyError
    Set LastError = pLastError
End Property

Public Function ServiceUrl(ByVal ServiceName As String, ByVal MethodName As String) As String
    ServiceUrl = pConfig.BaseUrl & "/" & ServiceName & "/" & MethodName
End Function

' Calls a unary RPC. RequestJson is the protoJSON request object ("{}" when empty).
' Returns the response protoJSON string. On failure returns "" and sets
' LastError, then raises a VBA error (use `On Error Resume Next` + check
' LastError if you prefer return-code style).
Public Function SendUnary(ByVal ServiceName As String, ByVal MethodName As String, _
                          ByVal RequestJson As String) As String
    Dim Http As Object, Url As String, Body As String
    Set pLastError = Nothing
    If Len(RequestJson) = 0 Then RequestJson = "{}"
    Url = ServiceUrl(ServiceName, MethodName)
    Set Http = NewWinHttp()
    On Error GoTo TransportFail
    Http.Open "POST", Url, False
    ApplyHeaders Http, "application/json"
    Http.Send RequestJson
    On Error GoTo 0
    Dim Status As Long
    Status = Http.Status
    If Status >= 200 And Status <= 299 Then
        Body = Http.ResponseText
        If Len(Body) = 0 Then Body = "{}"
        SendUnary = Body
        Exit Function
    End If
    On Error GoTo 0
    FailWithHttpError ServiceName, MethodName, Http
    Exit Function
TransportFail:
    Dim TransportErr As TokulyError
    Set TransportErr = New TokulyError
    TransportErr.Init 0, "unavailable", "transport error: " & Err.Description, _
        "", "", "", ServiceName & "/" & MethodName
    Set pLastError = TransportErr
    Err.Raise TOKULY_ERROR_NUMBER, "TokulyClient", TransportErr.Describe
End Function

' Calls a server-streaming RPC. Returns a Collection of message protoJSON
' strings in arrival order. If CallbackMacro is given (name of a Public Sub
' taking (MessageJson As String, Index As Long)), it is invoked per message
' via Application.Run when a host Application object is available.
' An end-stream error sets LastError and raises a VBA error AFTER any
' messages already received have been returned? No — VBA cannot return
' partial results through a raised error, so messages received before a
' terminal error are attached to LastError via DetailsJson ("receivedCount")
' and the caller re-collects by catching. Prefer checking LastError.
Public Function StreamCall(ByVal ServiceName As String, ByVal MethodName As String, _
                           ByVal RequestJson As String, _
                           Optional ByVal CallbackMacro As String = "") As Collection
    Dim Http As Object, Url As String
    Set pLastError = Nothing
    If Len(RequestJson) = 0 Then RequestJson = "{}"
    Url = ServiceUrl(ServiceName, MethodName)
    Set Http = NewWinHttp()
    On Error GoTo TransportFailStream
    Http.Open "POST", Url, False
    ApplyHeaders Http, "application/connect+json"
    Http.Send RequestJson
    On Error GoTo 0
    Dim Status As Long
    Status = Http.Status
    If Status < 200 Or Status > 299 Then
        FailWithHttpError ServiceName, MethodName, Http
        Exit Function
    End If
    Dim Raw() As Byte
    Raw = Http.ResponseBody
    Dim Parsed As Object, Msgs As Collection, i As Long
    Set Parsed = TokulyParseFrames(Raw)
    Set Msgs = Parsed("messages")
    If Len(CallbackMacro) > 0 Then
        For i = 1 To Msgs.Count
            FireCallback CallbackMacro, CStr(Msgs(i)), i
        Next i
    End If
    If Parsed("hasEndError") Then
        Dim StreamErr As TokulyError
        Set StreamErr = New TokulyError
        StreamErr.Init Status, CStr(Parsed("endCode")), CStr(Parsed("endMessage")), _
            GetHeader(Http, "x-tokuly-error"), CStr(Parsed("endDetails")), "", _
            ServiceName & "/" & MethodName
        Set pLastError = StreamErr
        Err.Raise TOKULY_ERROR_NUMBER, "TokulyClient", StreamErr.Describe
    End If
    Set StreamCall = Msgs
    Exit Function
TransportFailStream:
    Dim TransportErr2 As TokulyError
    Set TransportErr2 = New TokulyError
    TransportErr2.Init 0, "unavailable", "transport error: " & Err.Description, _
        "", "", "", ServiceName & "/" & MethodName
    Set pLastError = TransportErr2
    Err.Raise TOKULY_ERROR_NUMBER, "TokulyClient", TransportErr2.Describe
End Function

' ---- internals ----

Private Function NewWinHttp() As Object
    On Error GoTo NoWinHttp
    Set NewWinHttp = CreateObject("WinHttp.WinHTTPRequest.5.1")
    Dim Ms As Long
    Ms = pConfig.TimeoutMs
    NewWinHttp.SetTimeouts Ms, Ms, Ms, Ms
    Exit Function
NoWinHttp:
    Err.Raise 5, "TokulyClient", _
        "WinHttp.WinHTTPRequest.5.1 is unavailable. The VBA SDK requires Windows with WinHTTP."
End Function

Private Sub ApplyHeaders(ByVal Http As Object, ByVal ContentType As String)
    Http.SetRequestHeader "Content-Type", ContentType
    Http.SetRequestHeader "Accept", "application/json"
    Http.SetRequestHeader "Connect-Protocol-Version", TOKULY_PROTOCOL_VERSION
    If pConfig.HasAccessToken Then _
        Http.SetRequestHeader "Authorization", "Bearer " & pConfig.AccessToken
    If Len(pConfig.ClientPlatform) > 0 Then _
        Http.SetRequestHeader "x-tokuly-client", pConfig.ClientPlatform
End Sub

Private Function GetHeader(ByVal Http As Object, ByVal Name As String) As String
    On Error GoTo Missing
    GetHeader = Http.GetResponseHeader(Name)
    Exit Function
Missing:
    GetHeader = ""
End Function

' Builds LastError from a non-2xx response (Connect JSON or raw gateway body).
Private Sub FailWithHttpError(ByVal ServiceName As String, ByVal MethodName As String, _
                              ByVal Http As Object)
    Dim Status As Long, Body As String, Reason As String
    Dim Code As String, Msg As String, Details As String
    Status = Http.Status
    Reason = GetHeader(Http, "x-tokuly-error")
    Body = ""
    On Error Resume Next
    Body = Http.ResponseText
    On Error GoTo 0
    Code = "unknown"
    Msg = ""
    Details = ""
    If Len(Body) > 0 And IsJsonBody(Http) Then
        On Error GoTo RawFallback
        Dim Doc As Variant
        Doc = JsonParse(Body)
        If IsObject(Doc) Then
            Code = JsonGetString(Doc, "code", "unknown")
            Msg = JsonGetString(Doc, "message", "")
            If Doc.Exists("details") Then
                Dim D As Variant
                D = Doc("details")
                If IsObject(D) Then Details = JsonStringify(D)
            End If
        Else
            GoTo RawFallback
        End If
        On Error GoTo 0
    ElseIf Len(Body) > 0 Then
RawFallback:
        On Error GoTo 0
        If Len(Msg) = 0 Then Msg = Body
        Dim RawErr As TokulyError
        Set RawErr = New TokulyError
        RawErr.Init Status, Code, Msg, Reason, "", Body, ServiceName & "/" & MethodName
        Set pLastError = RawErr
        Err.Raise TOKULY_ERROR_NUMBER, "TokulyClient", RawErr.Describe
        Exit Sub
    End If
    On Error GoTo 0
    Dim Cerr As TokulyError
    Set Cerr = New TokulyError
    Cerr.Init Status, Code, Msg, Reason, Details, "", ServiceName & "/" & MethodName
    Set pLastError = Cerr
    Err.Raise TOKULY_ERROR_NUMBER, "TokulyClient", Cerr.Describe
End Sub

Private Function IsJsonBody(ByVal Http As Object) As Boolean
    Dim Ct As String
    Ct = LCase$(GetHeader(Http, "Content-Type"))
    If Len(Ct) = 0 Then Ct = LCase$(GetHeader(Http, "content-type"))
    IsJsonBody = (InStr(1, Ct, "json") > 0)
End Function

Private Sub FireCallback(ByVal MacroName As String, ByVal MessageJson As String, ByVal Index As Long)
    On Error GoTo NoHost
    Dim App As Object
    Set App = Application
    App.Run MacroName, MessageJson, Index
    Exit Sub
NoHost:
    On Error GoTo 0
End Sub
