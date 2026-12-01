{ Tokuly Pascal SDK - incremental Connect envelope parser.
  Server-streaming responses (application/connect+json) are a sequence of
  frames: 1 flag byte + 4-byte big-endian length + payload. Flag $00 is a
  data frame (protoJSON message), flag $02 is the end-stream frame whose
  JSON payload carries optional metadata and an optional error.
  Bytes are parsed as they arrive; a message is delivered without waiting
  for the rest of the stream, so this is a stream API, not buffer-all. }
unit tokulyenvelope;

{$mode objfpc}{$H+}

interface

uses
  Classes, SysUtils, fpjson, tokulyerrors, tokulyjson;

type
  TTokulyMessageEvent = procedure(const AMessageJson: string) of object;
  TTokulyEndEvent = procedure(AEndJson: TJSONObject) of object;

  TTokulyEnvelopeParser = class(TObject)
  private
    FBuffer: TBytes;
    FOnMessage: TTokulyMessageEvent;
    FOnEnd: TTokulyEndEvent;
    FMessageCount: Integer;
    FEndSeen: Boolean;
    procedure Deliver(const AFlags: Byte; const APayload: TBytes);
    function PayloadToString(const APayload: TBytes): string;
  public
    constructor Create(AOnMessage: TTokulyMessageEvent; AOnEnd: TTokulyEndEvent);
    { Feed newly received bytes; complete frames are delivered immediately. }
    procedure Feed(const AChunk: TBytes); overload;
    procedure Feed(const AChunk: RawByteString); overload;
    { Call when the HTTP body is complete; fails on truncated frames. }
    procedure Finish;
    property MessageCount: Integer read FMessageCount;
    property EndSeen: Boolean read FEndSeen;
  end;

function TokulyEncodeEnvelope(AFlags: Byte; const APayload: RawByteString): TBytes;

type
  { TMemoryStream that feeds every written byte into an envelope parser as
    it arrives. Pass it as the response stream of an HTTP POST and frames
    are decoded incrementally, straight off the socket. }
  TTokulyParsingStream = class(TMemoryStream)
  private
    FParser: TTokulyEnvelopeParser;
  public
    constructor Create(AParser: TTokulyEnvelopeParser);
    function Write(const Buffer; Count: Longint): Longint; override;
    function AsRawByteString: RawByteString;
  end;

implementation

function TokulyEncodeEnvelope(AFlags: Byte; const APayload: RawByteString): TBytes;
var
  Len: LongWord;
begin
  Result := nil;
  Len := Length(APayload);
  SetLength(Result, 5 + Len);
  Result[0] := AFlags;
  Result[1] := Byte((Len shr 24) and $FF);
  Result[2] := Byte((Len shr 16) and $FF);
  Result[3] := Byte((Len shr 8) and $FF);
  Result[4] := Byte(Len and $FF);
  if Len > 0 then
    Move(APayload[1], Result[5], Len);
end;

constructor TTokulyEnvelopeParser.Create(AOnMessage: TTokulyMessageEvent;
  AOnEnd: TTokulyEndEvent);
begin
  inherited Create;
  FOnMessage := AOnMessage;
  FOnEnd := AOnEnd;
  SetLength(FBuffer, 0);
end;

function TTokulyEnvelopeParser.PayloadToString(const APayload: TBytes): string;
begin
  SetLength(Result, Length(APayload));
  if Length(APayload) > 0 then
    Move(APayload[0], Result[1], Length(APayload));
end;

procedure TTokulyEnvelopeParser.Deliver(const AFlags: Byte; const APayload: TBytes);
var
  Text: string;
  EndJson: TJSONObject;
begin
  if (AFlags and $02) <> 0 then
  begin
    { End-stream frame. }
    if FEndSeen then
      raise ETokulyValidationError.Create('duplicate end-stream frame');
    FEndSeen := True;
    Text := PayloadToString(APayload);
    if Text = '' then
      EndJson := TJSONObject.Create
    else
      EndJson := TokulyParseObject(Text);
    try
      if Assigned(FOnEnd) then
        FOnEnd(EndJson);
    finally
      EndJson.Free;
    end;
  end
  else
  begin
    { Data frame. }
    if (AFlags and $01) <> 0 then
      raise ETokulyValidationError.Create(
        'compressed Connect envelopes are not supported');
    if FEndSeen then
      raise ETokulyValidationError.Create('data frame after end-stream frame');
    Inc(FMessageCount);
    if Assigned(FOnMessage) then
      FOnMessage(PayloadToString(APayload));
  end;
end;

procedure TTokulyEnvelopeParser.Feed(const AChunk: TBytes);
var
  OldLen, I: Integer;
  Flags: Byte;
  FrameLen: LongWord;
  Payload: TBytes;
begin
  if Length(AChunk) = 0 then
    Exit;
  OldLen := Length(FBuffer);
  SetLength(FBuffer, OldLen + Length(AChunk));
  for I := 0 to High(AChunk) do
    FBuffer[OldLen + I] := AChunk[I];
  while Length(FBuffer) >= 5 do
  begin
    Flags := FBuffer[0];
    FrameLen := (LongWord(FBuffer[1]) shl 24) or (LongWord(FBuffer[2]) shl 16) or
      (LongWord(FBuffer[3]) shl 8) or LongWord(FBuffer[4]);
    if FrameLen > 64 * 1024 * 1024 then
      raise ETokulyValidationError.Create('Connect frame exceeds 64 MiB');
    if LongWord(Length(FBuffer)) < 5 + FrameLen then
      Break;
    SetLength(Payload, FrameLen);
    for I := 0 to Integer(FrameLen) - 1 do
      Payload[I] := FBuffer[5 + I];
    Deliver(Flags, Payload);
    OldLen := Length(FBuffer) - 5 - Integer(FrameLen);
    for I := 0 to OldLen - 1 do
      FBuffer[I] := FBuffer[5 + Integer(FrameLen) + I];
    SetLength(FBuffer, OldLen);
  end;
end;

procedure TTokulyEnvelopeParser.Feed(const AChunk: RawByteString);
var
  B: TBytes;
begin
  SetLength(B, Length(AChunk));
  if Length(AChunk) > 0 then
    Move(AChunk[1], B[0], Length(AChunk));
  Feed(B);
end;

procedure TTokulyEnvelopeParser.Finish;
begin
  if Length(FBuffer) <> 0 then
    raise ETokulyValidationError.CreateFmt(
      'truncated Connect stream: %d trailing byte(s)', [Length(FBuffer)]);
end;

constructor TTokulyParsingStream.Create(AParser: TTokulyEnvelopeParser);
begin
  inherited Create;
  if AParser = nil then
    raise ETokulyConfigError.Create('envelope parser is required');
  FParser := AParser;
end;

function TTokulyParsingStream.Write(const Buffer; Count: Longint): Longint;
var
  Chunk: TBytes;
begin
  Result := Count;
  if Count <= 0 then
    Exit;
  SetLength(Chunk, Count);
  Move(Buffer, Chunk[0], Count);
  FParser.Feed(Chunk);
  inherited Write(Buffer, Count);
end;

function TTokulyParsingStream.AsRawByteString: RawByteString;
begin
  SetLength(Result, Size);
  if Size > 0 then
  begin
    Position := 0;
    ReadBuffer(Result[1], Size);
  end;
end;

end.
