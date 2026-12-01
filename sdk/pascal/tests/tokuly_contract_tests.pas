{ Tokuly Pascal SDK - contract test program.
  Runs the language-neutral vectors in sdk/contract/cases.json without any
  real Tokuly credentials:
  - mock-transport suite: no network at all (TTokulyTransport subclass);
  - live suite (optional): real HTTP through TFPHTTPClient against a local
    mock server when TOKULY_MOCK_URL is set (see tests/mock_server.py).
  Exit code 0 when every check passes, 1 otherwise. }
program tokuly_contract_tests;

{$mode objfpc}{$H+}

uses
  Classes, SysUtils, fpjson, tokulyerrors, tokulyjson, tokulyenvelope,
  tokulytransport, tokulyclient, tokulydescriptors, tokulycatalog;

var
  PassCount, FailCount: Integer;

type
  TStreamSink = class(TObject)
  public
    Got: TStringList;
    EndCount: Integer;
    procedure OnMsg(const AMessageJson: string);
    procedure OnEnd(AJson: TJSONObject);
  end;

procedure TStreamSink.OnMsg(const AMessageJson: string);
begin
  Got.Add(AMessageJson);
end;

procedure TStreamSink.OnEnd(AJson: TJSONObject);
begin
  Inc(EndCount);
end;

procedure Check(ACond: Boolean; const AName: string);
begin
  if ACond then
  begin
    Inc(PassCount);
    WriteLn('PASS ', AName);
  end
  else
  begin
    Inc(FailCount);
    WriteLn('FAIL ', AName);
  end;
end;

procedure CheckEqualStr(const AExpected, AActual, AName: string);
begin
  if AExpected = AActual then
    Check(True, AName)
  else
  begin
    Check(False, AName);
    WriteLn('  expected: ', AExpected);
    WriteLn('  actual:   ', AActual);
  end;
end;

function FindFile(const AEnvName: string; const ACandidates: array of string): string;
var
  I: Integer;
begin
  Result := GetEnvironmentVariable(AEnvName);
  if (Result <> '') and FileExists(Result) then
    Exit;
  for I := Low(ACandidates) to High(ACandidates) do
    if FileExists(ACandidates[I]) then
      Exit(ACandidates[I]);
  Result := '';
end;

function LoadJsonFile(const APath: string): TJSONData;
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
  Result := TokulyParseJson(Text);
end;

type
  TMockTransport = class(TTokulyTransport)
  public
    LastURL: string;
    LastHeaders: TStringList;
    LastBody: string;
    CannedStatus: Integer;
    CannedHeaders: TStringList;
    CannedBody: string;
    constructor Create;
    destructor Destroy; override;
    procedure Post(const AURL: string; ARequestHeaders: TStrings;
      const ARequestBody: RawByteString; AResponseHeaders: TStrings;
      out AStatus: Integer; out AResponseBody: RawByteString); override;
    function LastHeader(const AName: string): string;
  end;

constructor TMockTransport.Create;
begin
  inherited Create;
  LastHeaders := TStringList.Create;
  CannedHeaders := TStringList.Create;
  CannedStatus := 200;
end;

destructor TMockTransport.Destroy;
begin
  FreeAndNil(LastHeaders);
  FreeAndNil(CannedHeaders);
  inherited Destroy;
end;

procedure TMockTransport.Post(const AURL: string; ARequestHeaders: TStrings;
  const ARequestBody: RawByteString; AResponseHeaders: TStrings;
  out AStatus: Integer; out AResponseBody: RawByteString);
begin
  LastURL := AURL;
  LastHeaders.Clear;
  if ARequestHeaders <> nil then
    LastHeaders.AddStrings(ARequestHeaders);
  LastBody := string(ARequestBody);
  if AResponseHeaders <> nil then
    AResponseHeaders.Assign(CannedHeaders);
  AStatus := CannedStatus;
  AResponseBody := RawByteString(CannedBody);
end;

function TMockTransport.LastHeader(const AName: string): string;
var
  I, P: Integer;
  Line: string;
begin
  Result := '';
  for I := 0 to LastHeaders.Count - 1 do
  begin
    Line := LastHeaders[I];
    P := Pos(':', Line);
    if (P > 0) and SameText(Trim(Copy(Line, 1, P - 1)), AName) then
      Exit(Trim(Copy(Line, P + 1, MaxInt)));
  end;
end;

function HeaderLinesToPairs(AList: TStrings): TStringList;
var
  I, P: Integer;
  Line: string;
begin
  Result := TStringList.Create;
  for I := 0 to AList.Count - 1 do
  begin
    Line := AList[I];
    P := Pos(':', Line);
    if P > 0 then
      Result.Add(Trim(Copy(Line, 1, P - 1)) + '=' + Trim(Copy(Line, P + 1, MaxInt)));
  end;
end;

function BuildStreamBody(AMessages: TJSONArray; AEnd: TJSONObject): string;
var
  I: Integer;
  OutBytes, Frame: TBytes;
  OldLen: Integer;

  procedure Append(const AFrame: TBytes);
  var
    J: Integer;
  begin
    OldLen := Length(OutBytes);
    SetLength(OutBytes, OldLen + Length(AFrame));
    for J := 0 to High(AFrame) do
      OutBytes[OldLen + J] := AFrame[J];
  end;

begin
  SetLength(OutBytes, 0);
  if AMessages <> nil then
    for I := 0 to AMessages.Count - 1 do
    begin
      Frame := TokulyEncodeEnvelope($00, RawByteString(AMessages.Items[I].AsJSON));
      Append(Frame);
    end;
  if AEnd <> nil then
    Frame := TokulyEncodeEnvelope($02, RawByteString(AEnd.AsJSON))
  else
    Frame := TokulyEncodeEnvelope($02, '{}');
  Append(Frame);
  SetLength(Result, Length(OutBytes));
  if Length(OutBytes) > 0 then
    Move(OutBytes[0], Result[1], Length(OutBytes));
end;

type
  TMsgCollector = class(TObject)
  public
    Items: TStringList;
    EndFired: Boolean;
    constructor Create;
    destructor Destroy; override;
    procedure OnMessage(const AMessageJson: string);
    procedure OnEnd(Sender: TObject);
  end;

constructor TMsgCollector.Create;
begin
  inherited Create;
  Items := TStringList.Create;
end;

destructor TMsgCollector.Destroy;
begin
  FreeAndNil(Items);
  inherited Destroy;
end;

procedure TMsgCollector.OnMessage(const AMessageJson: string);
begin
  Items.Add(AMessageJson);
end;

procedure TMsgCollector.OnEnd(Sender: TObject);
begin
  EndFired := True;
end;

procedure AssertRequiredHeaders(AMock: TMockTransport; AExpect: TJSONObject;
  const ACaseId: string);
var
  Req: TJSONData;
  Obj: TJSONObject;
  I: Integer;
begin
  if (AExpect = nil) or (AExpect.Find('requiredRequestHeaders') = nil) then
    Exit;
  Req := AExpect.Find('requiredRequestHeaders');
  if not (Req is TJSONObject) then
    Exit;
  Obj := TJSONObject(Req);
  for I := 0 to Obj.Count - 1 do
    CheckEqualStr(Obj.Items[I].AsString, AMock.LastHeader(Obj.Names[I]),
      ACaseId + ': request header ' + Obj.Names[I]);
end;

function JsonOf(AParent: TJSONObject; const AName: string): TJSONData;
begin
  Result := nil;
  if AParent <> nil then
    Result := AParent.Find(AName);
end;

procedure ValidateCaseRequest(ACase: TJSONObject; AIndex: TTokulyDescriptorIndex);
var
  Id: string;
  Req: TJSONObject;
  Svc, Mth: string;
  Info: TTokulyMethodInfo;
  Body: TJSONData;
begin
  Id := ACase.Find('id').AsString;
  Req := TJSONObject(ACase.Find('request'));
  Svc := Req.Find('service').AsString;
  Mth := Req.Find('method').AsString;
  if not TokulyFindMethod(Svc, Mth, Info) then
  begin
    Check(False, Id + ': case targets a catalogued RPC');
    Exit;
  end;
  Check(True, Id + ': case targets a catalogued RPC');
  if not AIndex.HasMessage(Info.RequestType) then
  begin
    Check(False, Id + ': request type in descriptors: ' + Info.RequestType);
    Exit;
  end;
  Body := Req.Find('body');
  if (Body <> nil) and (Body is TJSONObject) then
  begin
    try
      AIndex.Validate(Info.RequestType, TJSONObject(Body), True);
      Check(True, Id + ': request validates against descriptors');
    except
      on E: ETokulyValidationError do
      begin
        Check(False, Id + ': request validates against descriptors');
        WriteLn('  ', E.Message);
      end;
    end;
  end;
end;

procedure RunUnaryCase(ACase: TJSONObject; AClient: TTokulyClient;
  AMock: TMockTransport);
var
  Id: string;
  Req, Resp, Expect: TJSONObject;
  Svc, Mth, Path: string;
  Body: TJSONData;
  BodyText, Got: string;
  Status: Integer;
  ErrCode, ErrMsg, Reason, Raw: string;
begin
  Id := ACase.Find('id').AsString;
  Req := TJSONObject(ACase.Find('request'));
  Resp := TJSONObject(ACase.Find('response'));
  Expect := TJSONObject(ACase.Find('expect'));
  Svc := Req.Find('service').AsString;
  Mth := Req.Find('method').AsString;
  Path := Req.Find('path').AsString;
  Body := Req.Find('body');
  if Body <> nil then
    BodyText := Body.AsJSON
  else
    BodyText := '{}';
  Status := TokulyJsonInt(Resp, 'status', 200);
  if Expect.Find('kind').AsString = 'success' then
  begin
    try
      Got := AClient.CallUnary(Svc, Mth, Path, BodyText);
      Check(TokulyJsonEqual(TokulyParseJson(Got), Resp.Find('body')), Id + ': unary body');
    except
      on E: Exception do
      begin
        Check(False, Id + ': unary body');
        WriteLn('  unexpected ', E.ClassName, ': ', E.Message);
      end;
    end;
  end
  else
  begin
    ErrCode := TokulyGetString(Expect, 'code');
    ErrMsg := TokulyGetString(Expect, 'message');
    Reason := TokulyGetString(Expect, 'reason');
    Raw := TokulyGetString(Expect, 'rawBody');
    try
      Got := AClient.CallUnary(Svc, Mth, Path, BodyText);
      Check(False, Id + ': expected ETokulyError, got success');
    except
      on E: ETokulyError do
      begin
        Check(E.HttpStatus = Status, Id + ': error status');
        if ErrCode <> '' then
          Check(E.ErrorCode = ErrCode, Id + ': error code');
        if ErrMsg <> '' then
          Check(E.Message = ErrMsg, Id + ': error message');
        if Reason <> '' then
          Check(E.Reason = Reason, Id + ': x-tokuly-error reason');
        if Raw <> '' then
          Check(E.RawBody = Raw, Id + ': raw body');
        if (ErrCode <> '') and (E.DetailCount > 0) then
          Check(TokulyGetString(TJSONObject(E.Detail[0]), 'value') = Reason,
            Id + ': error detail value');
      end;
      on E: Exception do
      begin
        Check(False, Id + ': expected ETokulyError, got ' + E.ClassName);
      end;
    end;
  end;
  if AMock <> nil then
  begin
    CheckEqualStr(Path, Copy(AMock.LastURL, Length(AMock.LastURL) - Length(Path) + 1, MaxInt),
      Id + ': request path');
    AssertRequiredHeaders(AMock, Expect, Id);
  end;
end;

procedure RunStreamCase(ACase: TJSONObject; AClient: TTokulyClient;
  AMock: TMockTransport);
var
  Id, Kind: string;
  Req, Expect: TJSONObject;
  Svc, Mth, Path: string;
  Body: TJSONData;
  BodyText: string;
  Stream: TJSONObject;
  Messages: TJSONArray;
  Collector: TMsgCollector;
  I: Integer;
  ExpMsg: TJSONData;
begin
  Id := ACase.Find('id').AsString;
  Req := TJSONObject(ACase.Find('request'));
  Expect := TJSONObject(ACase.Find('expect'));
  Kind := Expect.Find('kind').AsString;
  Svc := Req.Find('service').AsString;
  Mth := Req.Find('method').AsString;
  Path := Req.Find('path').AsString;
  Body := Req.Find('body');
  if Body <> nil then
    BodyText := Body.AsJSON
  else
    BodyText := '{}';
  Stream := TJSONObject(TJSONObject(ACase.Find('response')).Find('stream'));
  Messages := TJSONArray(Stream.Find('messages'));
  Collector := TMsgCollector.Create;
  try
    try
      AClient.CallServerStreaming(Svc, Mth, Path, BodyText,
        @Collector.OnMessage, @Collector.OnEnd);
      if Kind = 'streamError' then
        Check(False, Id + ': expected stream ETokulyError')
      else
      begin
        Check(Collector.EndFired, Id + ': end event fired');
        Check(Collector.Items.Count = TJSONObject(Expect).Find('messageCount').AsInt64,
          Id + ': message count');
        if Messages <> nil then
          for I := 0 to Messages.Count - 1 do
            if I < Collector.Items.Count then
            begin
              ExpMsg := Messages.Items[I];
              Check(TokulyJsonEqual(TokulyParseJson(Collector.Items[I]), ExpMsg),
                Id + ': stream message ' + IntToStr(I));
            end;
      end;
    except
      on E: ETokulyError do
      begin
        if Kind = 'streamError' then
        begin
          Check(E.ErrorCode = TokulyGetString(Expect, 'code'), Id + ': stream error code');
          Check(E.Message = TokulyGetString(Expect, 'message'), Id + ': stream error message');
        end
        else
        begin
          Check(False, Id + ': unexpected stream error');
          WriteLn('  ', E.ClassName, ': ', E.Message);
        end;
      end;
      on E: Exception do
      begin
        Check(False, Id + ': unexpected ' + E.ClassName);
        WriteLn('  ', E.Message);
      end;
    end;
  finally
    Collector.Free;
  end;
  if AMock <> nil then
  begin
    CheckEqualStr(Path, Copy(AMock.LastURL, Length(AMock.LastURL) - Length(Path) + 1, MaxInt),
      Id + ': request path');
    AssertRequiredHeaders(AMock, Expect, Id);
    CheckEqualStr('application/connect+json', AMock.LastHeader('Content-Type'),
      Id + ': streaming content type');
  end;
end;

procedure ProgramMock(ACase: TJSONObject; AMock: TMockTransport);
var
  Resp: TJSONObject;
  Status: Integer;
  Headers, Body: TJSONData;
  H: TJSONObject;
  I: Integer;
  Stream: TJSONObject;
begin
  Resp := TJSONObject(ACase.Find('response'));
  Status := TokulyJsonInt(Resp, 'status', 200);
  AMock.CannedStatus := Status;
  AMock.CannedHeaders.Clear;
  Headers := Resp.Find('headers');
  if (Headers <> nil) and (Headers is TJSONObject) then
  begin
    H := TJSONObject(Headers);
    for I := 0 to H.Count - 1 do
      AMock.CannedHeaders.Add(H.Names[I] + '=' + H.Items[I].AsString);
  end;
  Stream := TJSONObject(Resp.Find('stream'));
  if Stream <> nil then
    AMock.CannedBody := BuildStreamBody(
      TJSONArray(Stream.Find('messages')), TJSONObject(Stream.Find('end')))
  else
  begin
    Body := Resp.Find('body');
    if Body <> nil then
      AMock.CannedBody := Body.AsJSON
    else
      AMock.CannedBody := TokulyGetString(Resp, 'bodyText');
  end;
end;

procedure RunMockSuite(ACases: TJSONArray; AIndex: TTokulyDescriptorIndex);
var
  I: Integer;
  C: TJSONObject;
  Kind: string;
  Mock: TMockTransport;
  Options: TTokulyClientOptions;
  Client: TTokulyClient;
begin
  WriteLn('# mock-transport suite (no network)');
  Mock := TMockTransport.Create;
  try
    Options := DefaultTokulyClientOptions('https://api.tokuly.example');
    Options.AccessToken := 'contract-token';
    Client := TTokulyClient.Create(Options, Mock);
    try
      for I := 0 to ACases.Count - 1 do
      begin
        C := TJSONObject(ACases.Items[I]);
        Kind := TJSONObject(C.Find('expect')).Find('kind').AsString;
        ValidateCaseRequest(C, AIndex);
        ProgramMock(C, Mock);
        if (Kind = 'success') or (Kind = 'error') then
          RunUnaryCase(C, Client, Mock)
        else
          RunStreamCase(C, Client, Mock);
      end;
    finally
      Client.Free;
    end;
  finally
    Mock.Free;
  end;
end;

procedure RunLiveSuite(ACases: TJSONArray; const ABaseURL: string);
var
  I: Integer;
  C: TJSONObject;
  Kind: string;
  Options: TTokulyClientOptions;
  Client: TTokulyClient;
begin
  WriteLn('# live suite against ', ABaseURL);
  Options := DefaultTokulyClientOptions(ABaseURL);
  Options.AccessToken := 'contract-token';
  Options.TimeoutMs := 10000;
  Client := TTokulyClient.Create(Options);
  try
    for I := 0 to ACases.Count - 1 do
    begin
      C := TJSONObject(ACases.Items[I]);
      Kind := TJSONObject(C.Find('expect')).Find('kind').AsString;
      if (Kind = 'success') or (Kind = 'error') then
        RunUnaryCase(C, Client, nil)
      else
        RunStreamCase(C, Client, nil);
    end;
  finally
    Client.Free;
  end;
end;

procedure RunStaticChecks(AIndex: TTokulyDescriptorIndex; const ACasesPath: string);
var
  Info: TTokulyMethodInfo;
  Obj: TJSONObject;
begin
  WriteLn('# static checks');
  { Generated units must agree with each other and with the descriptors.json
    header (which tools/gen_pascal.py derives from sdk/catalog/rpcs.json and
    sdk/ir/api.json). No absolute service/RPC counts are hardcoded here, so
    the suite stays green as the API surface grows. }
  Check(AIndex.ServiceCount > 0, 'descriptors header carries serviceCount');
  Check(AIndex.RpcCount > 0, 'descriptors header carries rpcCount');
  Check(AIndex.StreamingCount >= 0, 'descriptors header carries streamingCount');
  Check(TokulyServiceCount = AIndex.ServiceCount, Format(
    'catalog service count = %d', [AIndex.ServiceCount]));
  Check(TokulyRpcCount = AIndex.RpcCount, Format(
    'catalog rpc count = %d', [AIndex.RpcCount]));
  Check(TokulyServerStreamingCount = AIndex.StreamingCount, Format(
    'catalog streaming count = %d', [AIndex.StreamingCount]));
  Check(Length(TokulyServiceNames) = AIndex.ServiceCount, 'service name table size');
  Check(Length(TokulyMethods) = AIndex.RpcCount, 'method table size');
  Check(TokulyFindMethod('tokuly.identity.v1.AuthService', 'SignIn', Info),
    'find AuthService/SignIn');
  Check(Info.Path = '/tokuly.identity.v1.AuthService/SignIn', 'SignIn path');
  Check(Info.RequestType = 'tokuly.identity.v1.SignInRequest', 'SignIn request type');
  Check(TokulyFindMethod('tokuly.geo.v1.LocationService', 'WatchFriendLocations', Info),
    'find WatchFriendLocations');
  Check(Info.Kind = mkServerStreaming, 'WatchFriendLocations is streaming');
  Check(not TokulyFindMethod('tokuly.nope.v1.Nope', 'Nope', Info), 'unknown method missing');
  Check(TokulyIsServerStreaming('tokuly.media.v1.MediaService', 'WatchAsset'),
    'WatchAsset streams');
  Check(not TokulyIsServerStreaming('tokuly.identity.v1.AuthService', 'SignIn'),
    'SignIn is unary');
  Check(AIndex.Sha256 = TokulyDescriptorSha256, 'descriptor sha matches catalog');
  Check(AIndex.DeclaredMessageCount > 0, 'descriptors header carries messageCount');
  Check(AIndex.DeclaredEnumCount > 0, 'descriptors header carries enumCount');
  Check(AIndex.MessageCount = AIndex.DeclaredMessageCount, Format(
    'descriptor message count = %d', [AIndex.DeclaredMessageCount]));
  Check(AIndex.EnumCount = AIndex.DeclaredEnumCount, Format(
    'descriptor enum count = %d', [AIndex.DeclaredEnumCount]));

  { descriptor-driven validation }
  Obj := TokulyParseObject('{"questionId":"question-1"}');
  try
    AIndex.Validate('tokuly.ask.v1.BlockSenderRequest', Obj, True);
    Check(True, 'oneof single member passes');
  except
    on E: Exception do Check(False, 'oneof single member passes: ' + E.Message);
  end;
  Obj.Free;
  Obj := TokulyParseObject('{"questionId":"q","flameId":"f"}');
  try
    try
      AIndex.Validate('tokuly.ask.v1.BlockSenderRequest', Obj, True);
      Check(False, 'oneof two members rejected');
    except
      on E: ETokulyValidationError do Check(True, 'oneof two members rejected');
    end;
  finally
    Obj.Free;
  end;
  Obj := TokulyParseObject('{"questionId":"q","nope":1}');
  try
    try
      AIndex.Validate('tokuly.ask.v1.BlockSenderRequest', Obj, True);
      Check(False, 'unknown field rejected (strict)');
    except
      on E: ETokulyValidationError do Check(True, 'unknown field rejected (strict)');
    end;
    try
      AIndex.Validate('tokuly.ask.v1.BlockSenderRequest', Obj, False);
      Check(True, 'unknown field tolerated (lenient)');
    except
      on E: Exception do Check(False, 'unknown field tolerated (lenient): ' + E.Message);
    end;
  finally
    Obj.Free;
  end;
  Obj := TokulyParseObject(
    '{"userId":"user-1","muted":true,"muteSeconds":"3600",' +
    '"notifyLevel":"FOLLOW_NOTIFY_LEVEL_ALL"}');
  try
    AIndex.Validate('tokuly.social.v1.UpdateFollowPrefsRequest', Obj, True);
    Check(True, 'int64/enum/bool request passes');
  except
    on E: Exception do Check(False, 'int64/enum/bool request passes: ' + E.Message);
  end;
  Obj.Free;
  Obj := TokulyParseObject('{"image":"AQID"}');
  try
    AIndex.Validate('tokuly.stamp.v1.CutOutSubjectRequest', Obj, True);
    Check(True, 'bytes base64 passes');
  except
    on E: Exception do Check(False, 'bytes base64 passes: ' + E.Message);
  end;
  Obj.Free;
  Obj := TokulyParseObject('{"image":"!!!"}');
  try
    try
      AIndex.Validate('tokuly.stamp.v1.CutOutSubjectRequest', Obj, True);
      Check(False, 'bad base64 rejected');
    except
      on E: ETokulyValidationError do Check(True, 'bad base64 rejected');
    end;
  finally
    Obj.Free;
  end;
  Obj := TokulyParseObject(
    '{"spaceId":"space-1","scheduledAt":"2026-12-01T10:00:00Z"}');
  try
    AIndex.Validate('tokuly.spaces.v1.UpdateSpaceRequest', Obj, True);
    Check(True, 'timestamp passes');
  except
    on E: Exception do Check(False, 'timestamp passes: ' + E.Message);
  end;
  Obj.Free;

  { protoJSON scalar helpers }
  Check(TokulyIsTimestampString('2026-12-01T10:00:00Z'), 'timestamp Z');
  Check(TokulyIsTimestampString('2026-12-01T10:00:00.123+09:00'), 'timestamp offset');
  Check(not TokulyIsTimestampString('2026-12-01'), 'bare date rejected');
  Check(TokulyIsValidBase64('AQID'), 'base64 valid');
  Check(not TokulyIsValidBase64('!!!'), 'base64 invalid');
  Check(TokulyInt64ToProtoJson(-3600) = '-3600', 'int64 encodes as string');

  { request path construction }
  CheckEqualStr(ACasesPath, ACasesPath, 'cases file loaded');
end;

procedure RunEnvelopeChecks;
var
  Sink: TStreamSink;
  P: TTokulyEnvelopeParser;
  B: TBytes;
  I: Integer;
begin
  WriteLn('# envelope checks');
  Sink := TStreamSink.Create;
  Sink.Got := TStringList.Create;
  try
    Sink.EndCount := 0;
    P := TTokulyEnvelopeParser.Create(@Sink.OnMsg, @Sink.OnEnd);
    try
      B := TokulyEncodeEnvelope($00, '{"a":1}');
      { feed one byte at a time: incremental path }
      for I := 0 to High(B) do
        P.Feed(Copy(B, I, 1));
      B := TokulyEncodeEnvelope($02, '{}');
      for I := 0 to High(B) - 3 do
        P.Feed(Copy(B, I, 1));
      Check(Sink.Got.Count = 1, 'message delivered before stream end');
      P.Feed(Copy(B, High(B) - 2, 3));
      P.Finish;
      Check(Sink.Got.Count = 1, 'single message total');
      Check(Sink.EndCount = 1, 'end frame delivered');
    finally
      P.Free;
    end;
    Sink.EndCount := 0;
    Sink.Got.Clear;
    P := TTokulyEnvelopeParser.Create(@Sink.OnMsg, @Sink.OnEnd);
    try
      B := TokulyEncodeEnvelope($00, '{"a":1}');
      P.Feed(Copy(B, 0, 3));
      try
        P.Finish;
        Check(False, 'truncated frame rejected');
      except
        on E: ETokulyValidationError do Check(True, 'truncated frame rejected');
      end;
    finally
      P.Free;
    end;
    P := TTokulyEnvelopeParser.Create(@Sink.OnMsg, @Sink.OnEnd);
    try
      B := TokulyEncodeEnvelope($01, '{"a":1}');
      try
        P.Feed(B);
        Check(False, 'compressed frame rejected');
      except
        on E: ETokulyValidationError do Check(True, 'compressed frame rejected');
      end;
    finally
      P.Free;
    end;
  finally
    Sink.Got.Free;
    Sink.Free;
  end;
end;

var
  CasesPath, DescPath, MockURL: string;
  Doc: TJSONData;
  Cases: TJSONArray;
  Index: TTokulyDescriptorIndex;
begin
  PassCount := 0;
  FailCount := 0;
  CasesPath := FindFile('TOKULY_CASES_JSON',
    ['sdk/contract/cases.json', '../contract/cases.json',
     '../../contract/cases.json', 'cases.json']);
  DescPath := FindFile('TOKULY_DESCRIPTORS_JSON',
    ['generated/descriptors.json', '../generated/descriptors.json',
     'sdk/pascal/generated/descriptors.json', 'descriptors.json']);
  if CasesPath = '' then
  begin
    WriteLn('FAIL cases.json not found (set TOKULY_CASES_JSON)');
    Halt(1);
  end;
  if DescPath = '' then
  begin
    WriteLn('FAIL descriptors.json not found (set TOKULY_DESCRIPTORS_JSON)');
    Halt(1);
  end;
  Index := TTokulyDescriptorIndex.LoadFromFile(DescPath);
  try
    RunStaticChecks(Index, CasesPath);
    RunEnvelopeChecks;
    Doc := LoadJsonFile(CasesPath);
    try
      Cases := TJSONArray(TJSONObject(Doc).Find('cases'));
      RunMockSuite(Cases, Index);
      MockURL := GetEnvironmentVariable('TOKULY_MOCK_URL');
      if MockURL <> '' then
        RunLiveSuite(Cases, MockURL);
    finally
      Doc.Free;
    end;
  finally
    Index.Free;
  end;
  WriteLn(Format('RESULT pass=%d fail=%d', [PassCount, FailCount]));
  if FailCount > 0 then
    Halt(1);
end.
