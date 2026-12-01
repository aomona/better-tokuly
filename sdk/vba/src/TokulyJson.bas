Attribute VB_Name = "TokulyJson"
Option Explicit

' Tokuly SDK for VBA — minimal pure-VBA JSON parser and serializer.
'
' No external references (no ScriptControl, no JsonConverter dependency).
' Objects decode to Scripting.Dictionary (late-bound), arrays to Collection,
' strings to String, numbers to Double, true/false to Boolean, null to Empty.
'
' This is a transport helper, not a schema validator: protoJSON field names
' (lowerCamelCase), enum strings, int64-as-string and bytes-as-base64 are
' passed through untouched. Field validation is the server's job; see README.

Private pText As String
Private pPos As Long
Private pLen As Long

' Parses a JSON document. Raises a VBA error on malformed input.
Public Function JsonParse(ByVal JsonText As String) As Variant
    pText = JsonText
    pPos = 1
    pLen = Len(JsonText)
    SkipWs
    If pPos > pLen Then Err.Raise 5, "TokulyJson", "Empty JSON document."
    JsonParse = ParseValue()
    SkipWs
    If pPos <= pLen Then Err.Raise 5, "TokulyJson", "Trailing characters after JSON value at position " & CStr(pPos) & "."
End Function

' Serializes Dictionaries / Collections / scalars to a JSON string.
Public Function JsonStringify(ByVal Value As Variant) As String
    If IsObject(Value) Then
        If TypeName(Value) = "Dictionary" Then
            JsonStringify = StringifyDict(Value)
        ElseIf TypeName(Value) = "Collection" Then
            JsonStringify = StringifyColl(Value)
        Else
            Err.Raise 5, "TokulyJson", "Cannot stringify object of type " & TypeName(Value) & "."
        End If
    ElseIf IsEmpty(Value) Or IsNull(Value) Then
        JsonStringify = "null"
    ElseIf VarType(Value) = vbBoolean Then
        If Value Then JsonStringify = "true" Else JsonStringify = "false"
    ElseIf IsNumeric(Value) Then
        JsonStringify = CStr(Value)
    Else
        JsonStringify = """" & JsonEscape(CStr(Value)) & """"
    End If
End Function

Public Function JsonEscape(ByVal S As String) As String
    Dim i As Long, Ch As String, OutS As String, Cd As Long
    OutS = ""
    For i = 1 To Len(S)
        Ch = Mid$(S, i, 1)
        Cd = AscW(Ch)
        Select Case Cd
            Case 34: OutS = OutS & "\"""
            Case 92: OutS = OutS & "\\"
            Case 8: OutS = OutS & "\b"
            Case 9: OutS = OutS & "\t"
            Case 10: OutS = OutS & "\n"
            Case 12: OutS = OutS & "\f"
            Case 13: OutS = OutS & "\r"
            Case Is < 32: OutS = OutS & "\u" & Right$("000" & Hex$(Cd), 4)
            Case Else: OutS = OutS & Ch
        End Select
    Next i
    JsonEscape = LCase$(OutS)
End Function

' Convenience: read a string member, returning DefaultValue when absent/null.
Public Function JsonGetString(ByVal Obj As Object, ByVal Key As String, _
                              Optional ByVal DefaultValue As String = "") As String
    If Obj Is Nothing Then
        JsonGetString = DefaultValue
        Exit Function
    End If
    If Not Obj.Exists(Key) Then
        JsonGetString = DefaultValue
        Exit Function
    End If
    Dim V As Variant
    V = Obj(Key)
    If IsEmpty(V) Or IsNull(V) Then
        JsonGetString = DefaultValue
    ElseIf IsObject(V) Then
        JsonGetString = DefaultValue
    Else
        JsonGetString = CStr(V)
    End If
End Function

' ---- parser internals ----

Private Sub SkipWs()
    Do While pPos <= pLen
        Select Case Mid$(pText, pPos, 1)
            Case " ", vbTab, vbCr, vbLf
                pPos = pPos + 1
            Case Else
                Exit Do
        End Select
    Loop
End Sub

Private Function ParseValue() As Variant
    Dim Ch As String
    If pPos > pLen Then Err.Raise 5, "TokulyJson", "Unexpected end of JSON input."
    Ch = Mid$(pText, pPos, 1)
    Select Case Ch
        Case "{": ParseValue = ParseObject()
        Case "[": ParseValue = ParseArray()
        Case """": ParseValue = ParseString()
        Case "t": ExpectLit "true": ParseValue = True
        Case "f": ExpectLit "false": ParseValue = False
        Case "n": ExpectLit "null": ParseValue = Empty
        Case Else: ParseValue = ParseNumber()
    End Select
End Function

Private Sub ExpectLit(ByVal Lit As String)
    If Mid$(pText, pPos, Len(Lit)) <> Lit Then _
        Err.Raise 5, "TokulyJson", "Invalid literal at position " & CStr(pPos) & "."
    pPos = pPos + Len(Lit)
End Sub

Private Function ParseObject() As Object
    Dim D As Object, K As String
    Set D = CreateObject("Scripting.Dictionary")
    pPos = pPos + 1 ' consume {
    SkipWs
    If Mid$(pText, pPos, 1) = "}" Then
        pPos = pPos + 1
        Set ParseObject = D
        Exit Function
    End If
    Do
        SkipWs
        If Mid$(pText, pPos, 1) <> """" Then _
            Err.Raise 5, "TokulyJson", "Expected string key at position " & CStr(pPos) & "."
        K = ParseString()
        SkipWs
        If Mid$(pText, pPos, 1) <> ":" Then _
            Err.Raise 5, "TokulyJson", "Expected ':' at position " & CStr(pPos) & "."
        pPos = pPos + 1
        SkipWs
        If D.Exists(K) Then D.Remove K
        D.Add K, ParseValue()
        SkipWs
        Select Case Mid$(pText, pPos, 1)
            Case ",": pPos = pPos + 1
            Case "}": pPos = pPos + 1: Exit Do
            Case Else: Err.Raise 5, "TokulyJson", "Expected ',' or '}' at position " & CStr(pPos) & "."
        End Select
    Loop
    Set ParseObject = D
End Function

Private Function ParseArray() As Collection
    Dim C As New Collection, Ch As String
    pPos = pPos + 1 ' consume [
    SkipWs
    If Mid$(pText, pPos, 1) = "]" Then
        pPos = pPos + 1
        Set ParseArray = C
        Exit Function
    End If
    Do
        SkipWs
        C.Add ParseValue()
        SkipWs
        Ch = Mid$(pText, pPos, 1)
        Select Case Ch
            Case ",": pPos = pPos + 1
            Case "]": pPos = pPos + 1: Exit Do
            Case Else: Err.Raise 5, "TokulyJson", "Expected ',' or ']' at position " & CStr(pPos) & "."
        End Select
    Loop
    Set ParseArray = C
End Function

Private Function ParseString() As String
    Dim OutS As String, Ch As String, Hex4 As String, Cd As Long
    Dim Hi As Long, Lo As Long
    pPos = pPos + 1 ' consume opening quote
    OutS = ""
    Do While pPos <= pLen
        Ch = Mid$(pText, pPos, 1)
        If Ch = """" Then
            pPos = pPos + 1
            ParseString = OutS
            Exit Function
        ElseIf Ch = "\" Then
            pPos = pPos + 1
            If pPos > pLen Then Exit Do
            Ch = Mid$(pText, pPos, 1)
            Select Case Ch
                Case """": OutS = OutS & """"
                Case "\": OutS = OutS & "\"
                Case "/": OutS = OutS & "/"
                Case "b": OutS = OutS & Chr$(8)
                Case "f": OutS = OutS & Chr$(12)
                Case "n": OutS = OutS & vbLf
                Case "r": OutS = OutS & vbCr
                Case "t": OutS = OutS & vbTab
                Case "u"
                    If pPos + 4 > pLen Then Err.Raise 5, "TokulyJson", "Bad \u escape at position " & CStr(pPos) & "."
                    Hex4 = Mid$(pText, pPos + 1, 4)
                    Cd = CLng("&H" & Hex4)
                    pPos = pPos + 4
                    ' surrogate pair?
                    If Cd >= &HD800& And Cd <= &HDBFF& Then
                        If Mid$(pText, pPos + 1, 2) = "\u" Then
                            Hi = Cd
                            Lo = CLng("&H" & Mid$(pText, pPos + 3, 4))
                            If Lo >= &HDC00& And Lo <= &HDFFF& Then
                                Cd = &H10000 + ((Hi - &HD800&) * &H400&) + (Lo - &HDC00&)
                                pPos = pPos + 6
                                OutS = OutS & ChrW$(&HD800& + ((Cd - &H10000) \ &H400&)) _
                                    & ChrW$(&HDC00& + ((Cd - &H10000) Mod &H400&))
                            Else
                                OutS = OutS & ChrW$(Hi)
                            End If
                        Else
                            OutS = OutS & ChrW$(Hi)
                        End If
                    Else
                        OutS = OutS & ChrW$(Cd)
                    End If
                Case Else: Err.Raise 5, "TokulyJson", "Bad escape at position " & CStr(pPos) & "."
            End Select
            pPos = pPos + 1
        Else
            OutS = OutS & Ch
            pPos = pPos + 1
        End If
    Loop
    Err.Raise 5, "TokulyJson", "Unterminated string."
End Function

Private Function ParseNumber() As Double
    Dim Start As Long, Ch As String
    Start = pPos
    Do While pPos <= pLen
        Ch = Mid$(pText, pPos, 1)
        Select Case Ch
            Case "0" To "9", "-", "+", ".", "e", "E"
                pPos = pPos + 1
            Case Else
                Exit Do
        End Select
    Loop
    If pPos = Start Then Err.Raise 5, "TokulyJson", "Invalid value at position " & CStr(pPos) & "."
    On Error GoTo BadNum
    ParseNumber = CDbl(Mid$(pText, Start, pPos - Start))
    Exit Function
BadNum:
    Err.Raise 5, "TokulyJson", "Invalid number at position " & CStr(Start) & "."
End Function

Private Function StringifyDict(ByVal D As Object) As String
    Dim K As Variant, First As Boolean, OutS As String
    OutS = "{"
    First = True
    For Each K In D.Keys
        If Not First Then OutS = OutS & ","
        First = False
        OutS = OutS & """" & JsonEscape(CStr(K)) & """:" & JsonStringify(D(K))
    Next K
    StringifyDict = OutS & "}"
End Function

Private Function StringifyColl(ByVal C As Collection) As String
    Dim i As Long, OutS As String
    OutS = "["
    For i = 1 To C.Count
        If i > 1 Then OutS = OutS & ","
        OutS = OutS & JsonStringify(C(i))
    Next i
    StringifyColl = OutS & "]"
End Function
