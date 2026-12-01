{ Tokuly Pascal SDK - HTTP transport abstraction.
  The default transport is fphttpclient (RTL, no third-party dependencies).
  Tests and custom runtimes can subclass TTokulyTransport. }
unit tokulytransport;

{$mode objfpc}{$H+}

interface

uses
  Classes, SysUtils, fphttpclient, tokulyerrors, tokulyenvelope;

type
  { Abstract POST transport. Implementations must not raise for HTTP error
    statuses; they report them via AStatus/AHeaders/ABody and raise only on
    I/O failures (connection refused, timeout, ...). }
  TTokulyTransport = class(TObject)
  public
    procedure Post(const AURL: string; ARequestHeaders: TStrings;
      const ARequestBody: RawByteString; AResponseHeaders: TStrings;
      out AStatus: Integer; out AResponseBody: RawByteString); virtual; abstract;
    { Streaming variant: response bytes are written to AResponseStream as
      they arrive (incremental, not buffer-all). The default implementation
      calls Post and copies the body in small slices; real transports
      should write socket data straight into the stream. }
    procedure PostStream(const AURL: string; ARequestHeaders: TStrings;
      const ARequestBody: RawByteString; AResponseHeaders: TStrings;
      out AStatus: Integer; AResponseStream: TStream); virtual;
  end;

  { fphttpclient-based transport with configurable timeouts.
    Not thread-safe: one instance serves one request at a time. }
  TTokulyHttpTransport = class(TTokulyTransport)
  private
    FConnectTimeoutMs: Integer;
    FIOTimeoutMs: Integer;
  public
    constructor Create(AConnectTimeoutMs: Integer = 10000;
      AIOTimeoutMs: Integer = 30000);
    procedure Post(const AURL: string; ARequestHeaders: TStrings;
      const ARequestBody: RawByteString; AResponseHeaders: TStrings;
      out AStatus: Integer; out AResponseBody: RawByteString); override;
    procedure PostStream(const AURL: string; ARequestHeaders: TStrings;
      const ARequestBody: RawByteString; AResponseHeaders: TStrings;
      out AStatus: Integer; AResponseStream: TStream); override;
    property ConnectTimeoutMs: Integer
      read FConnectTimeoutMs write FConnectTimeoutMs;
    property IOTimeoutMs: Integer read FIOTimeoutMs write FIOTimeoutMs;
  end;

{ Copies raw 'Name: value' header lines into Name=Value pairs so that
  Values[]/TokulyHeaderValue work even when values contain '=' (base64). }
procedure TokulyNormalizeHeaders(const ARaw: TStrings; ADest: TStrings);

implementation

uses
  opensslsockets;

procedure TokulyNormalizeHeaders(const ARaw: TStrings; ADest: TStrings);
var
  I, P: Integer;
  Line, Name, Value: string;
begin
  ADest.Clear;
  if ARaw = nil then
    Exit;
  for I := 0 to ARaw.Count - 1 do
  begin
    Line := ARaw[I];
    P := Pos(':', Line);
    if P > 0 then
    begin
      Name := Trim(Copy(Line, 1, P - 1));
      Value := Trim(Copy(Line, P + 1, MaxInt));
      ADest.Add(Name + '=' + Value);
    end;
  end;
end;

procedure TTokulyTransport.PostStream(const AURL: string;
  ARequestHeaders: TStrings; const ARequestBody: RawByteString;
  AResponseHeaders: TStrings; out AStatus: Integer;
  AResponseStream: TStream);
var
  Body: RawByteString;
  Slice: RawByteString;
  Done, N: Integer;
begin
  { Base implementation: full-body POST, then copied out in small slices so
    incremental parsers are exercised even with simple transports. }
  Post(AURL, ARequestHeaders, ARequestBody, AResponseHeaders, AStatus, Body);
  Done := 1;
  while Done <= Length(Body) do
  begin
    N := Length(Body) - Done + 1;
    if N > 7 then
      N := 7;
    Slice := Copy(Body, Done, N);
    AResponseStream.WriteBuffer(Slice[1], N);
    Inc(Done, N);
  end;
end;

constructor TTokulyHttpTransport.Create(AConnectTimeoutMs: Integer;
  AIOTimeoutMs: Integer);
begin
  inherited Create;
  FConnectTimeoutMs := AConnectTimeoutMs;
  FIOTimeoutMs := AIOTimeoutMs;
end;

procedure TTokulyHttpTransport.Post(const AURL: string;
  ARequestHeaders: TStrings; const ARequestBody: RawByteString;
  AResponseHeaders: TStrings; out AStatus: Integer;
  out AResponseBody: RawByteString);
var
  Client: TFPHTTPClient;
  ReqStream, RespStream: TStringStream;
  Allowed: array of Integer;
  I: Integer;
begin
  Client := TFPHTTPClient.Create(nil);
  try
    Client.AllowRedirect := False;
    Client.ConnectTimeout := FConnectTimeoutMs;
    Client.IOTimeout := FIOTimeoutMs;
    Client.RequestHeaders.Clear;
    if ARequestHeaders <> nil then
      Client.RequestHeaders.AddStrings(ARequestHeaders);
    ReqStream := TStringStream.Create(ARequestBody);
    try
      Client.RequestBody := ReqStream;
      RespStream := TStringStream.Create('');
      try
        { Accept the full 2xx/4xx/5xx range so Connect error bodies survive;
          redirect codes are excluded (AllowRedirect = False). }
        SetLength(Allowed, 1 + 200);
        Allowed[0] := 200;
        for I := 0 to 199 do
          Allowed[1 + I] := 400 + I;
        Client.HTTPMethod('POST', AURL, RespStream, Allowed);
        AStatus := Client.ResponseStatusCode;
        TokulyNormalizeHeaders(Client.ResponseHeaders, AResponseHeaders);
        AResponseBody := RespStream.DataString;
      finally
        RespStream.Free;
      end;
    finally
      ReqStream.Free;
    end;
  finally
    Client.Free;
  end;
end;

procedure TTokulyHttpTransport.PostStream(const AURL: string;
  ARequestHeaders: TStrings; const ARequestBody: RawByteString;
  AResponseHeaders: TStrings; out AStatus: Integer;
  AResponseStream: TStream);
var
  Client: TFPHTTPClient;
  ReqStream: TStringStream;
  Allowed: array of Integer;
  I: Integer;
begin
  Client := TFPHTTPClient.Create(nil);
  try
    Client.AllowRedirect := False;
    Client.ConnectTimeout := FConnectTimeoutMs;
    Client.IOTimeout := FIOTimeoutMs;
    Client.RequestHeaders.Clear;
    if ARequestHeaders <> nil then
      Client.RequestHeaders.AddStrings(ARequestHeaders);
    ReqStream := TStringStream.Create(ARequestBody);
    try
      Client.RequestBody := ReqStream;
      { Bytes flow socket -> AResponseStream as they arrive; a parsing
        stream therefore decodes frames incrementally. The status and
        headers are preserved even when frame parsing raises (that happens
        for non-200 responses, whose bodies are plain Connect JSON errors
        rather than frames), so the caller can surface a proper error. }
      try
        SetLength(Allowed, 1 + 200);
        Allowed[0] := 200;
        for I := 0 to 199 do
          Allowed[1 + I] := 400 + I;
        Client.HTTPMethod('POST', AURL, AResponseStream, Allowed);
      except
        on E: Exception do
        begin
          AStatus := Client.ResponseStatusCode;
          TokulyNormalizeHeaders(Client.ResponseHeaders, AResponseHeaders);
          raise;
        end;
      end;
      AStatus := Client.ResponseStatusCode;
      TokulyNormalizeHeaders(Client.ResponseHeaders, AResponseHeaders);
    finally
      ReqStream.Free;
    end;
  finally
    Client.Free;
  end;
end;

end.
