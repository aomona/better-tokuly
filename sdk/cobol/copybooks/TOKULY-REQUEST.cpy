      *> TOKULY-REQUEST.cpy -- unary request descriptor for TOKULY-CLIENT.
      *> The request body itself is a protoJSON document in a file
      *> (field names are lowerCamelCase, int64 is a JSON string,
      *> bytes are base64, Timestamp is RFC-3339). Build it with plain
      *> file I/O or with the example FILE-WRITE pattern; the helper
      *> forwards the bytes untouched and validates JSON syntax only.
       01 TOKULY-REQUEST.
          05 TOKULY-SERVICE-NAME  PIC X(64).
      *>   Fully-qualified service, e.g. "tokuly.identity.v1.AuthService".
      *>   Use TOKULY-LOOKUP (generated TOKULY-SERVICES.cpy) to verify.
          05 TOKULY-METHOD-NAME   PIC X(64).
      *>   RPC name exactly as published, e.g. "GetAuthCapabilities".
          05 TOKULY-REQUEST-FILE  PIC X(512).
      *>   Path of the protoJSON request body file ("{}" for empty).
          05 TOKULY-RESPONSE-FILE PIC X(512).
      *>   Path the success response body is written to.
          05 TOKULY-ERROR-FILE    PIC X(512).
      *>   Path the structured error document is written to on
      *>   failure (status/code/message/details/reason/rawBody).
          05 TOKULY-RESULT-FILE   PIC X(512).
      *>   Path of the flat KEY=value summary the client reads back
      *>   (KIND/EXIT/STATUS/CODE/REASON). Written by the helper.
          05 TOKULY-HEADERS-FILE  PIC X(512).
      *>   Optional (may be SPACES): response headers as JSON.
