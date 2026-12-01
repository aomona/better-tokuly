{ Tokuly Pascal SDK - protoJSON scalar helpers.
  Implements the protoJSON mapping used by the Connect JSON protocol:
  int64/uint64 are strings, bytes are base64, Timestamp is RFC 3339,
  enums are NAME strings (numbers accepted on input). }
unit tokulyjson;

{$mode objfpc}{$H+}

interface

uses
  Classes, SysUtils, fpjson, jsonparser, base64, tokulyerrors;

function TokulyParseJson(const AText: string): TJSONData;
function TokulyParseObject(const AText: string): TJSONObject;
function TokulyJsonEqual(A, B: TJSONData): Boolean;

function TokulyIsValidBase64(const S: string): Boolean;
function TokulyEncodeBytesBase64(const ABytes: TBytes): string;
function TokulyEncodeBytesBase64Str(const ARaw: RawByteString): string;
function TokulyDecodeBytesBase64(const S: string): TBytes;

function TokulyInt64ToProtoJson(AValue: Int64): string;
function TokulyUInt64ToProtoJson(AValue: QWord): string;
function TokulyProtoJsonToInt64(AData: TJSONData): Int64;
function TokulyJsonInt(AObject: TJSONObject; const AName: string;
  ADefault: Int64 = 0): Int64;

function TokulyIsTimestampString(const S: string): Boolean;

function TokulyGetString(AObject: TJSONObject; const AName: string;
  const ADefault: string = ''): string;

implementation

function TokulyParseJson(const AText: string): TJSONData;
var
  Parser: TJSONParser;
begin
  Parser := TJSONParser.Create(AText, []);
  try
    Result := Parser.Parse;
  except
    on E: Exception do
      raise ETokulyValidationError.Create('invalid JSON payload: ' + E.Message);
  end;
  Parser.Free;
end;

function TokulyParseObject(const AText: string): TJSONObject;
var
  Data: TJSONData;
begin
  Data := TokulyParseJson(AText);
  if not (Data is TJSONObject) then
  begin
    Data.Free;
    raise ETokulyValidationError.Create('expected a JSON object payload');
  end;
  Result := TJSONObject(Data);
end;

function TokulyJsonEqual(A, B: TJSONData): Boolean;
var
  AO, BO: TJSONObject;
  AA, BA: TJSONArray;
  I: Integer;
  Key: string;
  AV, BV: TJSONData;
begin
  if (A = nil) or (B = nil) then
    Exit(A = B);
  if A.JSONType <> B.JSONType then
    Exit(False);
  case A.JSONType of
    jtNull:
      Result := True;
    jtBoolean:
      Result := A.AsBoolean = B.AsBoolean;
    jtNumber:
      Result := A.AsFloat = B.AsFloat;
    jtString:
      Result := A.AsString = B.AsString;
    jtArray:
      begin
        AA := TJSONArray(A);
        BA := TJSONArray(B);
        if AA.Count <> BA.Count then
          Exit(False);
        for I := 0 to AA.Count - 1 do
          if not TokulyJsonEqual(AA.Items[I], BA.Items[I]) then
            Exit(False);
        Result := True;
      end;
    jtObject:
      begin
        AO := TJSONObject(A);
        BO := TJSONObject(B);
        if AO.Count <> BO.Count then
          Exit(False);
        for I := 0 to AO.Count - 1 do
        begin
          Key := AO.Names[I];
          BV := BO.Find(Key);
          if BV = nil then
            Exit(False);
          AV := AO.Items[I];
          if not TokulyJsonEqual(AV, BV) then
            Exit(False);
        end;
        Result := True;
      end;
  else
    Result := False;
  end;
end;

function TokulyIsValidBase64(const S: string): Boolean;
var
  I: Integer;
  C: Char;
  PadSeen: Boolean;
begin
  Result := False;
  if (Length(S) = 0) or (Length(S) mod 4 <> 0) then
    Exit;
  PadSeen := False;
  for I := 1 to Length(S) do
  begin
    C := S[I];
    if C = '=' then
      PadSeen := True
    else if PadSeen then
      Exit
    else if not (C in ['A'..'Z', 'a'..'z', '0'..'9', '+', '/']) then
      Exit;
  end;
  try
    DecodeStringBase64(RawByteString(S));
    Result := True;
  except
    Result := False;
  end;
end;

function TokulyEncodeBytesBase64(const ABytes: TBytes): string;
var
  Raw: RawByteString;
begin
  SetLength(Raw, Length(ABytes));
  if Length(ABytes) > 0 then
    Move(ABytes[0], Raw[1], Length(ABytes));
  Result := string(EncodeStringBase64(Raw));
end;

function TokulyEncodeBytesBase64Str(const ARaw: RawByteString): string;
begin
  Result := string(EncodeStringBase64(ARaw));
end;

function TokulyDecodeBytesBase64(const S: string): TBytes;
var
  Raw: RawByteString;
begin
  Result := nil;
  if not TokulyIsValidBase64(S) then
    raise ETokulyValidationError.Create('invalid base64 bytes value');
  Raw := DecodeStringBase64(RawByteString(S));
  SetLength(Result, Length(Raw));
  if Length(Raw) > 0 then
    Move(Raw[1], Result[0], Length(Raw));
end;

function TokulyInt64ToProtoJson(AValue: Int64): string;
begin
  Result := IntToStr(AValue);
end;

function TokulyUInt64ToProtoJson(AValue: QWord): string;
begin
  Result := IntToStr(AValue);
end;

function TokulyProtoJsonToInt64(AData: TJSONData): Int64;
begin
  if AData = nil then
    raise ETokulyValidationError.Create('missing int64 value');
  if AData.JSONType = jtString then
  begin
    if not TryStrToInt64(AData.AsString, Result) then
      raise ETokulyValidationError.CreateFmt('invalid int64 string: %s', [AData.AsString]);
  end
  else if AData.JSONType = jtNumber then
    Result := AData.AsInt64
  else
    raise ETokulyValidationError.Create('int64 must be a JSON string or number');
end;

function TokulyIsTimestampString(const S: string): Boolean;
var
  Ofs: Integer;

  function Digits(FromPos, Count: Integer): Boolean;
  var
    K: Integer;
  begin
    Result := False;
    if FromPos + Count - 1 > Length(S) then
      Exit;
    for K := FromPos to FromPos + Count - 1 do
      if not (S[K] in ['0'..'9']) then
        Exit;
    Result := True;
  end;

begin
  Result := False;
  { Minimal RFC 3339 check: YYYY-MM-DDTHH:MM:SS[.frac](Z|(+|-)HH:MM) }
  if Length(S) < 20 then
    Exit;
  if not Digits(1, 4) then Exit;
  if S[5] <> '-' then Exit;
  if not Digits(6, 2) then Exit;
  if S[8] <> '-' then Exit;
  if not Digits(9, 2) then Exit;
  if not (S[11] in ['T', 't']) then Exit;
  if not Digits(12, 2) then Exit;
  if S[14] <> ':' then Exit;
  if not Digits(15, 2) then Exit;
  if S[17] <> ':' then Exit;
  if not Digits(18, 2) then Exit;
  Ofs := 20;
  if (Ofs <= Length(S)) and (S[Ofs] = '.') then
  begin
    Inc(Ofs);
    if (Ofs > Length(S)) or not (S[Ofs] in ['0'..'9']) then
      Exit;
    while (Ofs <= Length(S)) and (S[Ofs] in ['0'..'9']) do
      Inc(Ofs);
  end;
  if Ofs > Length(S) then
    Exit;
  if S[Ofs] in ['Z', 'z'] then
    Exit(Ofs = Length(S));
  if not (S[Ofs] in ['+', '-']) then
    Exit;
  if Length(S) <> Ofs + 5 then
    Exit;
  if not Digits(Ofs + 1, 2) then Exit;
  if S[Ofs + 3] <> ':' then Exit;
  if not Digits(Ofs + 4, 2) then Exit;
  Result := True;
end;

function TokulyJsonInt(AObject: TJSONObject; const AName: string;
  ADefault: Int64): Int64;
var
  Data: TJSONData;
begin
  Result := ADefault;
  if AObject = nil then
    Exit;
  Data := AObject.Find(AName);
  if Data = nil then
    Exit;
  if Data.JSONType = jtNumber then
    Result := Data.AsInt64
  else if Data.JSONType = jtString then
    if not TryStrToInt64(Data.AsString, Result) then
      Result := ADefault;
end;

function TokulyGetString(AObject: TJSONObject; const AName: string;
  const ADefault: string): string;
var
  Data: TJSONData;
begin
  Result := ADefault;
  if AObject = nil then
    Exit;
  Data := AObject.Find(AName);
  if (Data <> nil) and (Data.JSONType = jtString) then
    Result := Data.AsString;
end;

end.
