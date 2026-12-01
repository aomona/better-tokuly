Attribute VB_Name = "TokulyStream"
Option Explicit

' Tokuly SDK for VBA — Connect streaming-protocol framing (application/connect+json).
'
' Wire format (Connect streaming protocol, JSON codec): a sequence of envelopes.
' Each envelope is a 5-byte header — flags byte + 4-byte big-endian length —
' followed by that many payload bytes (UTF-8 JSON).
'   flags &H00 : data frame, payload is one response message (protoJSON).
'   flags &H02 : end-stream frame, payload is {"metadata": {...}, "error": {...}|null}.
'   flags &H01 : compressed frame — rejected (client never negotiates compression).
'
' Pure VBA, no references. UTF-8 encode/decode is implemented below so CJK
' text (e.g. message bodies containing Japanese) survives the round trip.

Public Const TOKULY_FLAG_DATA As Long = 0
Public Const TOKULY_FLAG_END As Long = 2

' Parses a full streamed response body.
' Returns a Scripting.Dictionary with:
'   "messages"     -> Collection of message JSON strings (UTF-8 decoded)
'   "hasEndError"  -> Boolean
'   "endCode"      -> String Connect code from the end frame ("" when none)
'   "endMessage"   -> String message from the end frame ("" when none)
'   "endDetails"   -> raw JSON text of the end-frame "details" array ("" when none)
' Raises a VBA error on truncated frames or compressed payloads.
Public Function TokulyParseFrames(ByRef Data() As Byte) As Object
    Dim Result As Object, Msgs As New Collection
    Dim Pos As Long, Hi As Long, Flags As Long, FrameLen As Long
    Dim Payload() As Byte, PayloadJson As String
    Dim HasErr As Boolean, EndCode As String, EndMsg As String, EndDetails As String
    Set Result = CreateObject("Scripting.Dictionary")
    Hi = UBound(Data)
    If Hi < LBound(Data) Then GoTo Done
    Pos = LBound(Data)
    Do While Pos <= Hi
        If Pos + 4 > Hi Then _
            Err.Raise 5, "TokulyStream", "Truncated Connect envelope header at offset " & CStr(Pos) & "."
        Flags = Data(Pos)
        FrameLen = CLng(Data(Pos + 1)) * 16777216 + CLng(Data(Pos + 2)) * 65536) _
            + CLng(Data(Pos + 3)) * 256 + CLng(Data(Pos + 4))
        Pos = Pos + 5
        If FrameLen < 0 Or Pos + FrameLen - 1 > Hi Then _
            Err.Raise 5, "TokulyStream", "Truncated Connect frame payload at offset " & CStr(Pos) & "."
        If (Flags And &H1&) <> 0 Then _
            Err.Raise 5, "TokulyStream", "Compressed Connect frames are not supported."
        If FrameLen > 0 Then
            ReDim Payload(0 To FrameLen - 1)
            Dim i As Long
            For i = 0 To FrameLen - 1
                Payload(i) = Data(Pos + i)
            Next i
            PayloadJson = TokulyUtf8Decode(Payload)
        Else
            PayloadJson = ""
        End If
        Pos = Pos + FrameLen
        If (Flags And TOKULY_FLAG_END) <> 0 Then
            ParseEndPayload PayloadJson, HasErr, EndCode, EndMsg, EndDetails
        ElseIf (Flags And &HFE&) <> 0 Then
            Err.Raise 5, "TokulyStream", "Unknown Connect frame flags &H" & Hex$(Flags) & "."
        Else
            Msgs.Add PayloadJson
        End If
    Loop
Done:
    Result.Add "messages", Msgs
    Result.Add "hasEndError", HasErr
    Result.Add "endCode", EndCode
    Result.Add "endMessage", EndMsg
    Result.Add "endDetails", EndDetails
    Set TokulyParseFrames = Result
End Function

' Builds one data envelope for a protoJSON payload (used by tests / tooling).
Public Function TokulyBuildDataFrame(ByVal PayloadJson As String) As Byte()
    TokulyBuildDataFrame = TokulyBuildFrame(TOKULY_FLAG_DATA, PayloadJson)
End Function

' Builds one end-stream envelope; ErrorJson is "" or a {"code":..,"message":..} object.
Public Function TokulyBuildEndFrame(ByVal ErrorJson As String) As Byte()
    Dim Payload As String
    If Len(ErrorJson) > 0 Then
        Payload = "{""metadata"":{}" & ",""error"":" & ErrorJson & "}"
    Else
        Payload = "{""metadata"":{}}"
    End If
    TokulyBuildEndFrame = TokulyBuildFrame(TOKULY_FLAG_END, Payload)
End Function

' Concatenates two byte arrays (VBA has no built-in byte-string concat).
Public Function TokulyConcatBytes(ByRef A() As Byte, ByRef B() As Byte) As Byte()
    Dim OutB() As Byte, Na As Long, Nb As Long, i As Long
    Na = UBound(A) - LBound(A) + 1
    Nb = UBound(B) - LBound(B) + 1
    If Na <= 0 And Nb <= 0 Then
        ReDim OutB(0 To -1)
        TokulyConcatBytes = OutB
        Exit Function
    End If
    ReDim OutB(0 To Na + Nb - 1)
    For i = 0 To Na - 1
        OutB(i) = A(LBound(A) + i)
    Next i
    For i = 0 To Nb - 1
        OutB(Na + i) = B(LBound(B) + i)
    Next i
    TokulyConcatBytes = OutB
End Function

' ---- private helpers ----

Private Function TokulyBuildFrame(ByVal Flags As Long, ByVal PayloadJson As String) As Byte()
    Dim Body() As Byte, OutB() As Byte, L As Long, i As Long
    Body = TokulyUtf8Encode(PayloadJson)
    L = UBound(Body) - LBound(Body) + 1
    If L < 0 Then L = 0
    ReDim OutB(0 To 4 + L)
    OutB(0) = Flags And &HFF&
    OutB(1) = (L \ 16777216) And &HFF&
    OutB(2) = (L \ 65536) And &HFF&
    OutB(3) = (L \ 256) And &HFF&
    OutB(4) = L And &HFF&
    For i = 0 To L - 1
        OutB(5 + i) = Body(LBound(Body) + i)
    Next i
    TokulyBuildFrame = OutB
End Function

Private Sub ParseEndPayload(ByVal PayloadJson As String, ByRef HasErr As Boolean, _
                            ByRef EndCode As String, ByRef EndMsg As String, _
                            ByRef EndDetails As String)
    HasErr = False
    EndCode = ""
    EndMsg = ""
    EndDetails = ""
    If Len(PayloadJson) = 0 Then Exit Sub
    Dim Doc As Variant, ErrObj As Variant, Det As Variant
    On Error GoTo Malformed
    Doc = JsonParse(PayloadJson)
    If Not IsObject(Doc) Then Exit Sub
    If Not Doc.Exists("error") Then Exit Sub
    ErrObj = Doc("error")
    If IsEmpty(ErrObj) Or IsNull(ErrObj) Then Exit Sub
    If Not IsObject(ErrObj) Then Exit Sub
    HasErr = True
    EndCode = JsonGetString(ErrObj, "code")
    EndMsg = JsonGetString(ErrObj, "message")
    If ErrObj.Exists("details") Then
        Det = ErrObj("details")
        If IsObject(Det) Then EndDetails = JsonStringify(Det)
    End If
    Exit Sub
Malformed:
    Err.Raise 5, "TokulyStream", "Malformed end-stream payload: " & Err.Description
End Sub

' UTF-8 encode a VBA (UTF-16) string to a byte array (handles surrogates).
Public Function TokulyUtf8Encode(ByVal S As String) As Byte()
    Dim Tmp() As Byte, n As Long, i As Long, Cd As Long, Hi As Long, Lo As Long
    ReDim Tmp(0 To Len(S) * 4)
    n = 0
    i = 1
    Do While i <= Len(S)
        Cd = AscW(Mid$(S, i, 1))
        If Cd >= &HD800& And Cd <= &HDBFF& And i < Len(S) Then
            Hi = Cd
            Lo = AscW(Mid$(S, i + 1, 1))
            If Lo >= &HDC00& And Lo <= &HDFFF& Then
                Cd = &H10000 + ((Hi - &HD800&) * &H400&) + (Lo - &HDC00&)
                i = i + 1
            End If
        End If
        If Cd < &H80& Then
            Tmp(n) = Cd And &HFF&: n = n + 1
        ElseIf Cd < &H800& Then
            Tmp(n) = &HC0& Or ((Cd \ &H40&) And &H1F&): n = n + 1
            Tmp(n) = &H80& Or (Cd And &H3F&): n = n + 1
        ElseIf Cd < &H10000 Then
            Tmp(n) = &HE0& Or ((Cd \ &H1000&) And &HF&): n = n + 1
            Tmp(n) = &H80& Or ((Cd \ &H40&) And &H3F&): n = n + 1
            Tmp(n) = &H80& Or (Cd And &H3F&): n = n + 1
        Else
            Tmp(n) = &HF0& Or ((Cd \ &H40000) And &H7&): n = n + 1
            Tmp(n) = &H80& Or ((Cd \ &H1000&) And &H3F&): n = n + 1
            Tmp(n) = &H80& Or ((Cd \ &H40&) And &H3F&): n = n + 1
            Tmp(n) = &H80& Or (Cd And &H3F&): n = n + 1
        End If
        i = i + 1
    Loop
    Dim OutB() As Byte
    If n = 0 Then
        ReDim OutB(0 To -1)
    Else
        ReDim OutB(0 To n - 1)
        For i = 0 To n - 1
            OutB(i) = Tmp(i)
        Next i
    End If
    TokulyUtf8Encode = OutB
End Function

' UTF-8 decode a byte array to a VBA string (replacement char on bad input).
Public Function TokulyUtf8Decode(ByRef Data() As Byte) As String
    Dim OutS As String, i As Long, Hi As Long, n As Long
    Dim b1 As Long, b2 As Long, b3 As Long, b4 As Long, Cd As Long
    Hi = UBound(Data)
    If Hi < LBound(Data) Then
        TokulyUtf8Decode = ""
        Exit Function
    End If
    n = LBound(Data)
    OutS = ""
    i = n
    Do While i <= Hi
        b1 = Data(i)
        If b1 < &H80& Then
            OutS = OutS & ChrW$(b1): i = i + 1
        ElseIf b1 >= &HC2& And b1 <= &HDF& And i + 1 <= Hi Then
            b2 = Data(i + 1)
            If (b2 And &HC0&) <> &H80& Then GoTo BadByte
            Cd = ((b1 And &H1F&) * &H40&) Or (b2 And &H3F&)
            OutS = OutS & ChrW$(Cd): i = i + 2
        ElseIf b1 >= &HE0& And b1 <= &HEF& And i + 2 <= Hi Then
            b2 = Data(i + 1): b3 = Data(i + 2)
            If (b2 And &HC0&) <> &H80& Or (b3 And &HC0&) <> &H80& Then GoTo BadByte
            Cd = ((b1 And &HF&) * &H1000&) Or ((b2 And &H3F&) * &H40&) Or (b3 And &H3F&)
            OutS = OutS & ChrW$(Cd): i = i + 3
        ElseIf b1 >= &HF0& And b1 <= &HF4& And i + 3 <= Hi Then
            b2 = Data(i + 1): b3 = Data(i + 2): b4 = Data(i + 3)
            If (b2 And &HC0&) <> &H80& Or (b3 And &HC0&) <> &H80& Or (b4 And &HC0&) <> &H80& Then GoTo BadByte
            Cd = ((b1 And &H7&) * &H40000) Or ((b2 And &H3F&) * &H1000&) _
                Or ((b3 And &H3F&) * &H40&) Or (b4 And &H3F&)
            Cd = Cd - &H10000
            OutS = OutS & ChrW$(&HD800& + (Cd \ &H400&)) & ChrW$(&HDC00& + (Cd Mod &H400&))
            i = i + 4
        Else
BadByte:
            OutS = OutS & ChrW$(&HFFFD&): i = i + 1
        End If
    Loop
    TokulyUtf8Decode = OutS
End Function
