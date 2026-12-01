{ Tokuly Pascal SDK - error types.
  Mirrors the shared contract: HTTP status, Connect code/message/details,
  response metadata, x-tokuly-error reason and non-JSON raw bodies are
  preserved and surfaced as exceptions. }
unit tokulyerrors;

{$mode objfpc}{$H+}

interface

uses
  Classes, SysUtils, fpjson;

type
  { Raised for configuration errors (missing base URL, nil client, ...). }
  ETokulyConfigError = class(Exception);

  { Raised when client-side descriptor validation of a protoJSON payload fails. }
  ETokulyValidationError = class(Exception);

  { Raised for every failed RPC: Connect errors, transport errors and
    non-JSON gateway errors. Never returns an error as a value. }
  ETokulyError = class(Exception)
  private
    FDetails: TJSONArray;
    FMetadata: TStringList;
    function GetDetail(Index: Integer): TJSONData;
  public
    { HTTP status code of the response (0 when no HTTP response was received). }
    HttpStatus: Integer;
    { Connect error code in snake_case, e.g. 'resource_exhausted'.
      Empty when the failure is not a Connect JSON error (gateway/transport). }
    ErrorCode: string;
    { Machine-readable reason from the 'x-tokuly-error' response header. }
    Reason: string;
    { Raw response body for non-JSON error responses (gateway errors). }
    RawBody: string;
    constructor Create(const AMessage: string; AHttpStatus: Integer;
      const AErrorCode: string = ''; ADetails: TJSONArray = nil;
      const AReason: string = ''; const ARawBody: string = '';
      AMetadata: TStrings = nil);
    destructor Destroy; override;
    { Cloned error details array, or nil when the server sent none. }
    property Details: TJSONArray read FDetails;
    function DetailCount: Integer;
    property Detail[Index: Integer]: TJSONData read GetDetail; default;
    { Response headers/metadata (header names keep server casing). }
    property Metadata: TStringList read FMetadata;
    function HeaderValue(const AName: string): string;
  end;

function TokulyHeaderValue(AHeaders: TStrings; const AName: string): string;

implementation

function TokulyHeaderValue(AHeaders: TStrings; const AName: string): string;
var
  I: Integer;
begin
  Result := '';
  if AHeaders = nil then
    Exit;
  for I := 0 to AHeaders.Count - 1 do
    if SameText(AHeaders.Names[I], AName) then
      Exit(AHeaders.ValueFromIndex[I]);
end;

constructor ETokulyError.Create(const AMessage: string; AHttpStatus: Integer;
  const AErrorCode: string; ADetails: TJSONArray;
  const AReason: string; const ARawBody: string; AMetadata: TStrings);
begin
  inherited Create(AMessage);
  HttpStatus := AHttpStatus;
  ErrorCode := AErrorCode;
  Reason := AReason;
  RawBody := ARawBody;
  if ADetails <> nil then
    FDetails := TJSONArray(ADetails.Clone)
  else
    FDetails := nil;
  FMetadata := TStringList.Create;
  if AMetadata <> nil then
    FMetadata.Assign(AMetadata);
end;

destructor ETokulyError.Destroy;
begin
  FreeAndNil(FDetails);
  FreeAndNil(FMetadata);
  inherited Destroy;
end;

function ETokulyError.GetDetail(Index: Integer): TJSONData;
begin
  if (FDetails = nil) or (Index < 0) or (Index >= FDetails.Count) then
    raise ETokulyConfigError.CreateFmt('detail index %d out of range', [Index]);
  Result := FDetails.Items[Index];
end;

function ETokulyError.DetailCount: Integer;
begin
  if FDetails = nil then
    Result := 0
  else
    Result := FDetails.Count;
end;

function ETokulyError.HeaderValue(const AName: string): string;
begin
  Result := TokulyHeaderValue(FMetadata, AName);
end;

end.
