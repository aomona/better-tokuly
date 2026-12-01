{ Tokuly Pascal SDK - Connect JSON client.
  Transport: POST baseUrl + /service/method with Content-Type
  application/json (unary) or application/connect+json (server streaming),
  Connect-Protocol-Version: 1 and optional bearer token. Responses are
  protoJSON (lowerCamelCase). Errors become ETokulyError. }
unit tokulyclient;

{$mode objfpc}{$H+}

interface

uses
  Classes, SysUtils, fpjson, tokulyerrors, tokulyjson, tokulytransport,
  tokulyenvelope;

type
  TTokulyStreamMessageEvent = TTokulyMessageEvent;

  { Called to fetch a fresh bearer token; return '' for anonymous calls. }
  TGetAccessTokenEvent = function: string of object;

  TTokulyClientOptions = record
    BaseURL: string;
    AccessToken: string;
    ClientPlatform: string;
    TimeoutMs: Integer;
    ExtraHeaders: TStringList; { owned by the caller; copied on Create }
  end;

  TTokulyClient = class(TObject)
  private
    FBaseURL: string;
    FAccessToken: string;
    FClientPlatform: string;
    FTimeoutMs: Integer;
    FExtraHeaders: TStringList;
    FTransport: TTokulyTransport;
    FOwnsTransport: Boolean;
    FOnGetAccessToken: TGetAccessTokenEvent;
    function ResolveToken: string;
    function BuildURL(const APath: string): string;
    procedure BuildHeaders(AIsStreaming: Boolean; ADest: TStrings);
    function RaiseConnectError(AStatus: Integer; AHeaders: TStrings;
      const ABody: RawByteString): ETokulyError;
  public
    constructor Create(const AOptions: TTokulyClientOptions;
      ATransport: TTokulyTransport = nil);
    destructor Destroy; override;
    function CallUnary(const AServiceName, AMethodName, APath,
      ARequestJson: string; AResponseMeta: TStrings = nil): string;
    procedure CallServerStreaming(const AServiceName, AMethodName, APath,
      ARequestJson: string; AOnMessage: TTokulyStreamMessageEvent;
      AOnEnd: TNotifyEvent = nil; AResponseMeta: TStrings = nil);
    property BaseURL: string read FBaseURL;
    property OnGetAccessToken: TGetAccessTokenEvent
      read FOnGetAccessToken write FOnGetAccessToken;
  end;

function DefaultTokulyClientOptions(const ABaseURL: string): TTokulyClientOptions;

implementation

function DefaultTokulyClientOptions(const ABaseURL: string): TTokulyClientOptions;
begin
  Result.BaseURL := ABaseURL;
  Result.AccessToken := '';
  Result.ClientPlatform := '';
  Result.TimeoutMs := 30000;
  Result.ExtraHeaders := nil;
end;

function TrimTrailingSlashes(const S: string): string;
var
  L: Integer;
begin
  Result := S;
  L := Length(Result);
  while (L > 0) and (Result[L] = '/') do
    Dec(L);
  SetLength(Result, L);
end;

constructor TTokulyClient.Create(const AOptions: TTokulyClientOptions;
  ATransport: TTokulyTransport);
begin
  inherited Create;
  if Trim(AOptions.BaseURL) = '' then
    raise ETokulyConfigError.Create('BaseURL is required');
  FBaseURL := TrimTrailingSlashes(Trim(AOptions.BaseURL));
  FAccessToken := AOptions.AccessToken;
  FClientPlatform := AOptions.ClientPlatform;
  FTimeoutMs := AOptions.TimeoutMs;
  if FTimeoutMs <= 0 then
    FTimeoutMs := 30000;
  FExtraHeaders := TStringList.Create;
  if AOptions.ExtraHeaders <> nil then
    FExtraHeaders.Assign(AOptions.ExtraHeaders);
  if ATransport <> nil then
  begin
    FTransport := ATransport;
    FOwnsTransport := False;
  end
  else
  begin
    FTransport := TTokulyHttpTransport.Create(10000, FTimeoutMs);
    FOwnsTransport := True;
  end;
end;

destructor TTokulyClient.Destroy;
begin
  if FOwnsTransport then
    FreeAndNil(FTransport);
  FreeAndNil(FExtraHeaders);
  inherited Destroy;
end;

function TTokulyClient.ResolveToken: string;
begin
  if Assigned(FOnGetAccessToken) then
    Result := FOnGetAccessToken()
  else
    Result := FAccessToken;
end;

function TTokulyClient.BuildURL(const APath: string): string;
begin
  if (APath <> '') and (APath[1] = '/') then
    Result := FBaseURL + APath
  else
    Result := FBaseURL + '/' + APath;
end;

procedure TTokulyClient.BuildHeaders(AIsStreaming: Boolean; ADest: TStrings);
var
  Token: string;
  I: Integer;
begin
  ADest.Clear;
  if AIsStreaming then
    ADest.Add('Content-Type: application/connect+json')
  else
    ADest.Add('Content-Type: application/json');
  ADest.Add('Connect-Protocol-Version: 1');
  Token := ResolveToken;
  if Token <> '' then
    ADest.Add('Authorization: Bearer ' + Token);
  if FClientPlatform <> '' then
    ADest.Add('X-Tokuly-Client: ' + FClientPlatform);
  for I := 0 to FExtraHeaders.Count - 1 do
    ADest.Add(FExtraHeaders[I]);
end;

function TTokulyClient.RaiseConnectError(AStatus: Integer; AHeaders: TStrings;
  const ABody: RawByteString): ETokulyError;
var
  Data: TJSONData;
  Obj: TJSONObject;
  Code, Msg, Reason: string;
  Details: TJSONArray;
  D: TJSONData;
  Meta: TStringList;
begin
  Reason := TokulyHeaderValue(AHeaders, 'x-tokuly-error');
  Meta := TStringList.Create;
  try
    if AHeaders <> nil then
      Meta.Assign(AHeaders);
    Data := nil;
    try
      if ABody <> '' then
        Data := GetJSON(string(ABody));
    except
      Data := nil;
    end;
    if (Data <> nil) and (Data is TJSONObject) then
    begin
      Obj := TJSONObject(Data);
      try
        Code := TokulyGetString(Obj, 'code');
        Msg := TokulyGetString(Obj, 'message');
        if Msg = '' then
          Msg := 'request failed with status ' + IntToStr(AStatus);
        Details := nil;
        D := Obj.Find('details');
        if (D <> nil) and (D is TJSONArray) then
          Details := TJSONArray(D);
        Result := ETokulyError.Create(Msg, AStatus, Code, Details, Reason, '', Meta);
      finally
        Data.Free;
      end;
    end
    else
      Result := ETokulyError.Create(
        'request failed with status ' + IntToStr(AStatus) +
        ' and non-JSON body', AStatus, '', nil, Reason, string(ABody), Meta);
  finally
    Meta.Free;
  end;
end;

function TTokulyClient.CallUnary(const AServiceName, AMethodName, APath,
  ARequestJson: string; AResponseMeta: TStrings): string;
var
  ReqHeaders, RespHeaders: TStringList;
  URL: string;
  Body: RawByteString;
  Status: Integer;
  RespBody: RawByteString;
begin
  if ARequestJson = '' then
    Body := '{}'
  else
    Body := RawByteString(ARequestJson);
  ReqHeaders := TStringList.Create;
  RespHeaders := TStringList.Create;
  try
    BuildHeaders(False, ReqHeaders);
    URL := BuildURL(APath);
    FTransport.Post(URL, ReqHeaders, Body, RespHeaders, Status, RespBody);
    if AResponseMeta <> nil then
      AResponseMeta.Assign(RespHeaders);
    if (Status >= 200) and (Status < 300) then
      Result := string(RespBody)
    else
      raise RaiseConnectError(Status, RespHeaders, RespBody);
  finally
    ReqHeaders.Free;
    RespHeaders.Free;
  end;
end;

type
  TStreamBridge = class(TObject)
  public
    OnMessage: TTokulyStreamMessageEvent;
    OnEnd: TNotifyEvent;
    EndError: ETokulyError;
    EndJson: TJSONObject;
    procedure HandleMessage(const AMessageJson: string);
    procedure HandleEnd(AJson: TJSONObject);
  end;

procedure TStreamBridge.HandleMessage(const AMessageJson: string);
begin
  if Assigned(OnMessage) then
    OnMessage(AMessageJson);
end;

procedure TStreamBridge.HandleEnd(AJson: TJSONObject);
var
  ErrObj: TJSONData;
  Code, Msg: string;
  Details: TJSONArray;
  D: TJSONData;
begin
  EndJson := TJSONObject(AJson.Clone);
  ErrObj := AJson.Find('error');
  if (ErrObj <> nil) and (ErrObj is TJSONObject) and
    (TJSONObject(ErrObj).Count > 0) then
  begin
    Code := TokulyGetString(TJSONObject(ErrObj), 'code');
    Msg := TokulyGetString(TJSONObject(ErrObj), 'message');
    if Msg = '' then
      Msg := 'stream ended with error';
    Details := nil;
    D := TJSONObject(ErrObj).Find('details');
    if (D <> nil) and (D is TJSONArray) then
      Details := TJSONArray(D);
    EndError := ETokulyError.Create(Msg, 200, Code, Details, '', '', nil);
  end;
end;

procedure TTokulyClient.CallServerStreaming(const AServiceName, AMethodName,
  APath, ARequestJson: string; AOnMessage: TTokulyStreamMessageEvent;
  AOnEnd: TNotifyEvent; AResponseMeta: TStrings);
var
  ReqHeaders, RespHeaders: TStringList;
  URL: string;
  Body: RawByteString;
  Status: Integer;
  Bridge: TStreamBridge;
  Parser: TTokulyEnvelopeParser;
  Sink: TTokulyParsingStream;
begin
  if ARequestJson = '' then
    Body := '{}'
  else
    Body := RawByteString(ARequestJson);
  ReqHeaders := TStringList.Create;
  RespHeaders := TStringList.Create;
  try
    BuildHeaders(True, ReqHeaders);
    URL := BuildURL(APath);
    { Incremental decode: the response stream feeds the envelope parser
      as bytes arrive, so each message is delivered without waiting for
      the rest of the stream. }
    Bridge := TStreamBridge.Create;
    try
      Bridge.OnMessage := AOnMessage;
      Bridge.OnEnd := AOnEnd;
      Parser := TTokulyEnvelopeParser.Create(
        @Bridge.HandleMessage, @Bridge.HandleEnd);
      try
        Sink := TTokulyParsingStream.Create(Parser);
        try
          { A non-200 response carries a plain Connect JSON error, not
            frames, so frame parsing raises while buffering the raw body.
            Convert that into the same ETokulyError as the unary path. }
          Status := 0;
          try
            FTransport.PostStream(URL, ReqHeaders, Body, RespHeaders, Status, Sink);
            Parser.Finish;
          except
            on E: ETokulyValidationError do
            begin
              if (Status <> 0) and ((Status < 200) or (Status >= 300)) then
                raise RaiseConnectError(Status, RespHeaders, Sink.AsRawByteString)
              else
                raise;
            end;
          end;
          if (Status < 200) or (Status >= 300) then
            raise RaiseConnectError(Status, RespHeaders, Sink.AsRawByteString);
        finally
          Sink.Free;
        end;
      finally
        Parser.Free;
      end;
      if AResponseMeta <> nil then
        AResponseMeta.Assign(RespHeaders);
      if Bridge.EndJson = nil then
        raise ETokulyError.Create(
          'stream ended without an end-stream frame', Status, '', nil, '', '', RespHeaders);
      if Bridge.EndError <> nil then
        raise Bridge.EndError;
      if Assigned(AOnEnd) then
        AOnEnd(Self);
    finally
      Bridge.EndJson.Free;
      if (Bridge.EndError = nil) then
        Bridge.Free
      else
      begin
        { EndError escapes via raise; free the bridge shell only. }
        Bridge.EndError := nil;
        Bridge.Free;
      end;
    end;
  finally
    ReqHeaders.Free;
    RespHeaders.Free;
  end;
end;

end.
