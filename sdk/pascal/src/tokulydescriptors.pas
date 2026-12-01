{ Tokuly Pascal SDK - descriptor-driven protoJSON validation.
  Field metadata comes from generated/descriptors.json, which is produced
  from sdk/ir/api.json (compiler-validated FileDescriptorSet), never from
  .proto text. ValidateRequest is strict (requests we send); ValidateResponse
  is lenient about unknown fields (servers may be newer than this SDK). }
unit tokulydescriptors;

{$mode objfpc}{$H+}

interface

uses
  Classes, SysUtils, fpjson, jsonparser, tokulyerrors, tokulyjson;

type
  TTokulyFieldInfo = record
    Name: string;
    JsonName: string;
    Number: Integer;
    Cardinality: string;
    Kind: string;
    OneofIndex: Integer;
    TypeName: string;
  end;

  TTokulyDescriptorIndex = class(TObject)
  private
    FMessages: TJSONObject;
    FEnums: TJSONObject;
    FSha256: string;
    FOwned: Boolean;
    FServiceCount: Integer;
    FRpcCount: Integer;
    FStreamingCount: Integer;
    FDeclaredMessageCount: Integer;
    FDeclaredEnumCount: Integer;
    function FindMessage(const AFullName: string): TJSONObject;
    function FindEnum(const AFullName: string): TJSONObject;
    procedure CheckValue(const AField: TTokulyFieldInfo; AData: TJSONData;
      const APath: string; AStrict: Boolean; ADepth: Integer);
    procedure ValidateDepth(const AFullName: string; AJson: TJSONObject;
      AStrict: Boolean; ADepth: Integer);
  public
    constructor Create(AMessages, AEnums: TJSONObject; const ASha256: string;
      AOwned: Boolean = False; AServiceCount: Integer = -1;
      ARpcCount: Integer = -1; AStreamingCount: Integer = -1;
      ADeclaredMessageCount: Integer = -1; ADeclaredEnumCount: Integer = -1);
    destructor Destroy; override;
    class function LoadFromFile(const APath: string): TTokulyDescriptorIndex;
    class function LoadFromJson(const AText: string): TTokulyDescriptorIndex;
    function HasMessage(const AFullName: string): Boolean;
    function MessageFieldCount(const AFullName: string): Integer;
    function MessageOneofs(const AFullName: string): TStringArray;
    procedure Validate(const AFullName: string; AJson: TJSONObject;
      AStrict: Boolean);
    property Sha256: string read FSha256;
    { Declared API-surface counts from the descriptors.json header, written by
      tools/gen_pascal.py from sdk/catalog/rpcs.json and sdk/ir/api.json.
      -1 when the document has no header (hand-built index). }
    property ServiceCount: Integer read FServiceCount;
    property RpcCount: Integer read FRpcCount;
    property StreamingCount: Integer read FStreamingCount;
    property DeclaredMessageCount: Integer read FDeclaredMessageCount;
    property DeclaredEnumCount: Integer read FDeclaredEnumCount;
    function MessageCount: Integer;
    function EnumCount: Integer;
  end;

function DefaultTokulyDescriptorPath: string;

implementation

function DefaultTokulyDescriptorPath: string;
begin
  Result := ExtractFilePath(ParamStr(0)) + 'descriptors.json';
end;

constructor TTokulyDescriptorIndex.Create(AMessages, AEnums: TJSONObject;
  const ASha256: string; AOwned: Boolean; AServiceCount: Integer;
  ARpcCount: Integer; AStreamingCount: Integer; ADeclaredMessageCount: Integer;
  ADeclaredEnumCount: Integer);
begin
  inherited Create;
  FMessages := AMessages;
  FEnums := AEnums;
  FSha256 := ASha256;
  FOwned := AOwned;
  FServiceCount := AServiceCount;
  FRpcCount := ARpcCount;
  FStreamingCount := AStreamingCount;
  FDeclaredMessageCount := ADeclaredMessageCount;
  FDeclaredEnumCount := ADeclaredEnumCount;
end;

destructor TTokulyDescriptorIndex.Destroy;
begin
  if FOwned then
  begin
    FreeAndNil(FMessages);
    FreeAndNil(FEnums);
  end;
  inherited Destroy;
end;

class function TTokulyDescriptorIndex.LoadFromFile(const APath: string): TTokulyDescriptorIndex;
var
  Stream: TFileStream;
  Text: string;
begin
  Stream := TFileStream.Create(APath, fmOpenRead or fmShareDenyWrite);
  try
    SetLength(Text, Stream.Size);
    if Stream.Size > 0 then
      Stream.ReadBuffer(Text[1], Stream.Size);
  finally
    Stream.Free;
  end;
  Result := LoadFromJson(Text);
end;

class function TTokulyDescriptorIndex.LoadFromJson(const AText: string): TTokulyDescriptorIndex;
var
  Root: TJSONData;
  Messages, Enums: TJSONObject;
  Sha: string;
begin
  Root := TokulyParseJson(AText);
  try
    if not (Root is TJSONObject) then
      raise ETokulyValidationError.Create('descriptor root must be an object');
    Messages := TJSONObject(TJSONObject(Root).Find('messages'));
    Enums := TJSONObject(TJSONObject(Root).Find('enums'));
    Sha := TokulyGetString(TJSONObject(Root), 'descriptorSha256');
    if (Messages = nil) or (Enums = nil) then
      raise ETokulyValidationError.Create('descriptor file misses messages/enums');
    Result := TTokulyDescriptorIndex.Create(
      TJSONObject(Messages.Clone), TJSONObject(Enums.Clone), Sha, True,
      TokulyJsonInt(TJSONObject(Root), 'serviceCount', -1),
      TokulyJsonInt(TJSONObject(Root), 'rpcCount', -1),
      TokulyJsonInt(TJSONObject(Root), 'streamingCount', -1),
      TokulyJsonInt(TJSONObject(Root), 'messageCount', -1),
      TokulyJsonInt(TJSONObject(Root), 'enumCount', -1));
  finally
    Root.Free;
  end;
end;

function TTokulyDescriptorIndex.FindMessage(const AFullName: string): TJSONObject;
var
  Data: TJSONData;
begin
  Result := nil;
  if FMessages = nil then
    Exit;
  Data := FMessages.Find(AFullName);
  if (Data <> nil) and (Data is TJSONObject) then
    Result := TJSONObject(Data);
end;

function TTokulyDescriptorIndex.FindEnum(const AFullName: string): TJSONObject;
var
  Data: TJSONData;
begin
  Result := nil;
  if FEnums = nil then
    Exit;
  Data := FEnums.Find(AFullName);
  if (Data <> nil) and (Data is TJSONObject) then
    Result := TJSONObject(Data);
end;

function TTokulyDescriptorIndex.HasMessage(const AFullName: string): Boolean;
begin
  Result := FindMessage(AFullName) <> nil;
end;

function TTokulyDescriptorIndex.MessageCount: Integer;
begin
  if FMessages = nil then
    Result := 0
  else
    Result := FMessages.Count;
end;

function TTokulyDescriptorIndex.EnumCount: Integer;
begin
  if FEnums = nil then
    Result := 0
  else
    Result := FEnums.Count;
end;

function TTokulyDescriptorIndex.MessageFieldCount(const AFullName: string): Integer;
var
  Msg: TJSONObject;
  Fields: TJSONData;
begin
  Result := -1;
  Msg := FindMessage(AFullName);
  if Msg = nil then
    Exit;
  Fields := Msg.Find('f');
  if (Fields <> nil) and (Fields is TJSONArray) then
    Result := TJSONArray(Fields).Count;
end;

function TTokulyDescriptorIndex.MessageOneofs(const AFullName: string): TStringArray;
var
  Msg: TJSONObject;
  Data: TJSONData;
  Arr: TJSONArray;
  I: Integer;
begin
  Result := nil;
  Msg := FindMessage(AFullName);
  if Msg = nil then
    Exit;
  Data := Msg.Find('o');
  if (Data = nil) or not (Data is TJSONArray) then
    Exit;
  Arr := TJSONArray(Data);
  SetLength(Result, Arr.Count);
  for I := 0 to Arr.Count - 1 do
    Result[I] := Arr.Items[I].AsString;
end;

procedure TTokulyDescriptorIndex.CheckValue(const AField: TTokulyFieldInfo;
  AData: TJSONData; const APath: string; AStrict: Boolean; ADepth: Integer);

  procedure Fail(const AMsg: string);
  begin
    raise ETokulyValidationError.CreateFmt('invalid value at %s: %s', [APath, AMsg]);
  end;

  function IsTimestamp: Boolean;
  begin
    Result := (AField.Kind = '.google.protobuf.Timestamp') or
      (AField.TypeName = 'google.protobuf.Timestamp') or
      (AField.TypeName = '.google.protobuf.Timestamp');
  end;

var
  EnumDef: TJSONObject;
  S: string;
  Num: Int64;
  IsInt: Boolean;
begin
  if AField.Kind = 'string' then
  begin
    if AData.JSONType <> jtString then
      Fail('expected string');
  end
  else if AField.Kind = 'bool' then
  begin
    if AData.JSONType <> jtBoolean then
      Fail('expected bool');
  end
  else if (AField.Kind = 'int32') or (AField.Kind = 'sint32') or
    (AField.Kind = 'sfixed32') or (AField.Kind = 'uint32') or (AField.Kind = 'fixed32') then
  begin
    if not (AData.JSONType in [jtNumber, jtString]) then
      Fail('expected 32-bit integer');
    if AData.JSONType = jtString then
      if not TryStrToInt64(AData.AsString, Num) then
        Fail('not an integer string');
  end
  else if (AField.Kind = 'int64') or (AField.Kind = 'sint64') or
    (AField.Kind = 'sfixed64') or (AField.Kind = 'uint64') or (AField.Kind = 'fixed64') then
  begin
    { protoJSON: 64-bit integers are strings (numbers accepted on input). }
    if not (AData.JSONType in [jtNumber, jtString]) then
      Fail('expected 64-bit integer');
    if AData.JSONType = jtString then
    begin
      S := AData.AsString;
      IsInt := TryStrToInt64(S, Num);
      if not IsInt then
        { uint64 range may exceed Int64; accept pure digits too }
        IsInt := (S <> '') and (S[1] in ['0'..'9']);
      if not IsInt then
        Fail('not an integer string');
    end;
  end
  else if (AField.Kind = 'float') or (AField.Kind = 'double') then
  begin
    if not (AData.JSONType in [jtNumber, jtString]) then
      Fail('expected number');
  end
  else if AField.Kind = 'bytes' then
  begin
    if AData.JSONType <> jtString then
      Fail('expected base64 string');
    if AStrict and not TokulyIsValidBase64(AData.AsString) then
      Fail('not valid base64');
  end
  else if AField.Kind = 'enum' then
  begin
    EnumDef := FindEnum(AField.TypeName);
    if AData.JSONType = jtString then
    begin
      if (EnumDef = nil) or (EnumDef.Find(AData.AsString) = nil) then
        if AStrict then
          Fail('unknown enum value ' + AData.AsString);
    end
    else if AData.JSONType <> jtNumber then
      Fail('expected enum name or number');
  end
  else if (AField.Kind = 'message') or (Copy(AField.Kind, 1, 1) = '.') then
  begin
    if IsTimestamp then
    begin
      if AData.JSONType <> jtString then
        Fail('expected RFC 3339 timestamp string');
      if AStrict and not TokulyIsTimestampString(AData.AsString) then
        Fail('not an RFC 3339 timestamp');
    end
    else
    begin
      if AData.JSONType <> jtObject then
        Fail('expected object');
      { Recurse into nested messages known to the descriptors (depth
        guard protects against recursive message definitions). }
      if AStrict and (ADepth < 16) and HasMessage(AField.TypeName) then
        ValidateDepth(AField.TypeName, TJSONObject(AData), True, ADepth + 1);
    end;
  end;
end;

procedure TTokulyDescriptorIndex.Validate(const AFullName: string;
  AJson: TJSONObject; AStrict: Boolean);
begin
  ValidateDepth(AFullName, AJson, AStrict, 0);
end;

procedure TTokulyDescriptorIndex.ValidateDepth(const AFullName: string;
  AJson: TJSONObject; AStrict: Boolean; ADepth: Integer);
var
  Msg: TJSONObject;
  Fields: TJSONArray;
  F: TJSONObject;
  Info: TTokulyFieldInfo;
  Data: TJSONData;
  Known: TStringList;
  OneofMembers: array of Integer;
  OneofSeen: array of Boolean;
  I, J, K: Integer;
begin
  Msg := FindMessage(AFullName);
  if Msg = nil then
    raise ETokulyValidationError.Create('unknown message ' + AFullName);
  Fields := TJSONArray(Msg.Find('f'));
  if Fields = nil then
    raise ETokulyValidationError.Create('message has no fields: ' + AFullName);
  Known := TStringList.Create;
  try
    Known.Sorted := True;
    Known.Duplicates := dupIgnore;
    { Member counts per oneof index: synthetic single-field oneofs
      (_muted, _notify_level, ...) never conflict; real oneofs hold
      at most one member. }
    SetLength(OneofMembers, 64);
    SetLength(OneofSeen, 64);
    for I := 0 to Fields.Count - 1 do
    begin
      F := TJSONObject(Fields.Items[I]);
      J := F.Find('oneof').AsInt64;
      if J >= 0 then
      begin
        if J >= Length(OneofMembers) then
        begin
          SetLength(OneofMembers, J + 64);
          SetLength(OneofSeen, J + 64);
        end;
        OneofMembers[J] := OneofMembers[J] + 1;
      end;
    end;
    for I := 0 to Fields.Count - 1 do
    begin
      F := TJSONObject(Fields.Items[I]);
      Known.Add(F.Find('j').AsString);
    end;
    for I := 0 to AJson.Count - 1 do
      if Known.IndexOf(AJson.Names[I]) < 0 then
      begin
        if AStrict then
          raise ETokulyValidationError.CreateFmt(
            'unknown field %s for %s', [AJson.Names[I], AFullName]);
      end;
    for I := 0 to Fields.Count - 1 do
    begin
      F := TJSONObject(Fields.Items[I]);
      Info.JsonName := F.Find('j').AsString;
      Info.Name := F.Find('n').AsString;
      Info.Number := F.Find('num').AsInt64;
      Info.Cardinality := F.Find('card').AsString;
      Info.Kind := F.Find('kind').AsString;
      Info.OneofIndex := F.Find('oneof').AsInt64;
      Info.TypeName := TokulyGetString(F, 'type');
      Data := AJson.Find(Info.JsonName);
      if Data = nil then
        Continue;
      if Info.Cardinality = 'repeated' then
      begin
        if not (Data is TJSONArray) then
          raise ETokulyValidationError.CreateFmt(
            'field %s must be an array', [Info.JsonName]);
        for K := 0 to TJSONArray(Data).Count - 1 do
          CheckValue(Info, TJSONArray(Data).Items[K],
            AFullName + '.' + Info.JsonName + Format('[%d]', [K]), AStrict, ADepth);
      end
      else
        CheckValue(Info, Data, AFullName + '.' + Info.JsonName, AStrict, ADepth);
      { Real oneofs (2+ fields sharing one index) carry at most one member.
        Synthetic single-field oneofs (_muted, _notify_level, ...) always pass. }
      if (Info.OneofIndex >= 0) and (Info.OneofIndex < Length(OneofMembers)) and
        (OneofMembers[Info.OneofIndex] > 1) then
      begin
        if OneofSeen[Info.OneofIndex] then
          raise ETokulyValidationError.CreateFmt(
            'oneof holds more than one member (field %s)', [Info.JsonName]);
        OneofSeen[Info.OneofIndex] := True;
      end;
    end;
  finally
    Known.Free;
  end;
end;

end.
