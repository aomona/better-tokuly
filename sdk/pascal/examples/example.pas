{ Tokuly Pascal SDK - minimal example.
  Runs without real Tokuly credentials against the local mock server:
    python3 tests/mock_server.py          # prints TOKULY_MOCK_URL=...
    TOKULY_BASE_URL=<url> ./example
  Compile:
    fpc -Mobjfpc -Sh -Fu../src -Fu../generated example.pas
  Or see the README for the exact commands. }
program example;

{$mode objfpc}{$H+}

uses
  Classes, SysUtils, fpjson, tokulyerrors, tokulyclient, tokulyservices;

type
  TWatcher = class(TObject)
  public
    procedure OnLocation(const AMessageJson: string);
    procedure OnDone(Sender: TObject);
  end;

procedure TWatcher.OnLocation(const AMessageJson: string);
var
  Data: TJSONData;
begin
  Data := GetJSON(AMessageJson);
  try
    WriteLn('  stream message: ', Data.AsJSON);
  finally
    Data.Free;
  end;
end;

procedure TWatcher.OnDone(Sender: TObject);
begin
  WriteLn('  stream ended.');
end;

var
  BaseURL, Token: string;
  Options: TTokulyClientOptions;
  Client: TTokulyClient;
  Auth: TAuthServiceClient;
  Geo: TLocationServiceClient;
  Watcher: TWatcher;
  Resp: string;
begin
  BaseURL := GetEnvironmentVariable('TOKULY_BASE_URL');
  if BaseURL = '' then
    BaseURL := 'http://127.0.0.1:8080';
  Token := GetEnvironmentVariable('TOKULY_ACCESS_TOKEN');

  Options := DefaultTokulyClientOptions(BaseURL);
  Options.AccessToken := Token;
  Options.ClientPlatform := 'pascal/example';
  Client := TTokulyClient.Create(Options);
  try
    { 1. Unary RPC through a generated service client. }
    Auth := TAuthServiceClient.Create(Client);
    try
      Resp := Auth.GetAuthCapabilities('{}');
      WriteLn('GetAuthCapabilities -> ', Resp);
    finally
      Auth.Free;
    end;

    { 2. Server-streaming RPC: messages arrive incrementally. }
    Geo := TLocationServiceClient.Create(Client);
    Watcher := TWatcher.Create;
    try
      WriteLn('WatchFriendLocations ...');
      Geo.WatchFriendLocations('{}', @Watcher.OnLocation, @Watcher.OnDone);
    finally
      Watcher.Free;
      Geo.Free;
    end;

    { 3. Errors surface as ETokulyError with code/message/reason. }
    try
      Resp := Client.CallUnary('tokuly.identity.v1.AuthService', 'CheckHandle',
        '/tokuly.identity.v1.AuthService/CheckHandle', '{"handle":"rate-limited"}');
      WriteLn('unexpected success: ', Resp);
    except
      on E: ETokulyError do
        WriteLn('CheckHandle failed as expected: status=', E.HttpStatus,
          ' code=', E.ErrorCode, ' reason=', E.Reason,
          ' message=', E.Message);
    end;
  finally
    Client.Free;
  end;
end.
