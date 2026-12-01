VERSION 1.0 CLASS
BEGIN
  MultiUse = -1  'True
END
Attribute VB_Name = "TokulyError"
Attribute VB_GlobalNameSpace = False
Attribute VB_Creatable = False
Attribute VB_PredeclaredId = False
Attribute VB_Exposed = False
Option Explicit

' Tokuly SDK for VBA — structured error (Connect code/message/details + metadata).
'
' The SDK never returns an error payload as a normal result: failed RPCs set
' TokulyClient.LastError to an instance of this class AND raise a VBA error
' (Err.Number = TOKULY_ERROR_NUMBER) so both `On Error` and explicit
' `If Client.LastError Is Nothing` styles work.

Public HttpStatus As Long
Public Code As String
Public MessageText As String
' Machine-readable reason from the x-tokuly-error response header (may be "").
Public Reason As String
' Raw JSON text of the Connect "details" array (may be "").
Public DetailsJson As String
' Raw body when the server did not return JSON (gateway errors, may be "").
Public RawBody As String
' "service/Method" of the failed RPC (may be "").
Public RpcName As String

Public Sub Init(ByVal Status As Long, ByVal ErrCode As String, _
                ByVal ErrMessage As String, Optional ByVal ErrReason As String = "", _
                Optional ByVal ErrDetailsJson As String = "", _
                Optional ByVal ErrRawBody As String = "", _
                Optional ByVal ErrRpcName As String = "")
    HttpStatus = Status
    Code = ErrCode
    MessageText = ErrMessage
    Reason = ErrReason
    DetailsJson = ErrDetailsJson
    RawBody = ErrRawBody
    RpcName = ErrRpcName
End Sub

Public Function Describe() As String
    Dim Parts As String
    Parts = "TokulyError status=" & CStr(HttpStatus) & " code=" & Code _
        & " message=" & MessageText
    If Len(Reason) > 0 Then Parts = Parts & " reason=" & Reason
    If Len(RpcName) > 0 Then Parts = Parts & " rpc=" & RpcName
    If Len(RawBody) > 0 Then Parts = Parts & " raw=" & RawBody
    Describe = Parts
End Function

Public Function IsNotFound() As Boolean
    IsNotFound = (Code = "not_found")
End Function

Public Function IsUnauthenticated() As Boolean
    IsUnauthenticated = (Code = "unauthenticated" Or HttpStatus = 401)
End Function
