Attribute VB_Name = "TokulyServices"
Option Explicit

' Tokuly SDK for VBA — generic dispatcher over the generated RPC catalog.
'
' The generated files (generated/TokulyCatalog*.bas, TokulyMethods_*.bas) hold
' all 123 services / 1154 RPCs. This module holds the small hand-written core:
' path building, kind lookup, and the Call/Stream entry points. Per-RPC thin
' wrappers call TokulyClient directly; use TokulyCall when the method is only
' known at runtime (e.g. looping over a table of RPC names).

Private pCatalog As Object
Private pCatalogReady As Boolean

' "service/Method" -> Connect path "/service/Method".
Public Function TokulyServicePath(ByVal ServiceName As String, ByVal MethodName As String) As String
    TokulyServicePath = "/" & ServiceName & "/" & MethodName
End Function

' "unary" or "server_streaming"; "" when the pair is not in the catalog.
Public Function TokulyRpcKind(ByVal ServiceName As String, ByVal MethodName As String) As String
    EnsureCatalog
    Dim Key As String
    Key = ServiceName & "/" & MethodName
    If pCatalog.Exists(Key) Then
        TokulyRpcKind = CStr(pCatalog(Key))
    Else
        TokulyRpcKind = ""
    End If
End Function

Public Function TokulyIsStreaming(ByVal ServiceName As String, ByVal MethodName As String) As Boolean
    TokulyIsStreaming = (TokulyRpcKind(ServiceName, MethodName) = "server_streaming")
End Function

' Late-bound call by runtime names. Returns a protoJSON String for unary RPCs
' or a Collection of message JSON strings for server-streaming RPCs.
' Raises a VBA error for unknown service/Method pairs.
Public Function TokulyCall(ByVal Client As TokulyClient, ByVal ServiceName As String, _
                           ByVal MethodName As String, ByVal RequestJson As String) As Variant
    Dim Kind As String
    Kind = TokulyRpcKind(ServiceName, MethodName)
    If Kind = "unary" Then
        TokulyCall = Client.SendUnary(ServiceName, MethodName, RequestJson)
    ElseIf Kind = "server_streaming" Then
        Set TokulyCall = Client.StreamCall(ServiceName, MethodName, RequestJson)
    Else
        Err.Raise 5, "TokulyServices", "Unknown RPC: " & ServiceName & "/" & MethodName & "."
    End If
End Function

' Number of RPC entries in the generated catalog (1154 at codegen time).
Public Function TokulyRpcCount() As Long
    EnsureCatalog
    TokulyRpcCount = pCatalog.Count
End Function

' Number of distinct services in the generated catalog (123 at codegen time).
Public Function TokulyServiceCount() As Long
    EnsureCatalog
    Dim Seen As Object, K As Variant, Svc As String
    Set Seen = CreateObject("Scripting.Dictionary")
    For Each K In pCatalog.Keys
        Svc = Left$(CStr(K), InStr(CStr(K), "/") - 1)
        If Not Seen.Exists(Svc) Then Seen.Add Svc, 1
    Next K
    TokulyServiceCount = Seen.Count
End Function

' For tests/diagnostics: resets the lazily built catalog cache.
Public Sub TokulyResetCatalog()
    Set pCatalog = Nothing
    pCatalogReady = False
End Sub

Private Sub EnsureCatalog()
    If pCatalogReady Then Exit Sub
    Set pCatalog = CreateObject("Scripting.Dictionary")
    TokulyRegisterCatalog pCatalog
    pCatalogReady = True
End Sub
