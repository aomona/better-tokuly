      *> TOKULY-CONFIG.cpy -- client configuration record.
      *> COPY once in WORKING-STORAGE and pass BY REFERENCE to
      *> TOKULY-CLIENT and TOKULY-STREAM. All text fields are blank-
      *> padded; the called programs trim trailing spaces.
       01 TOKULY-CONFIG.
          05 TOKULY-BASE-URL      PIC X(256).
      *>   API origin, e.g. "https://api.tokuly.example". The Connect
      *>   path "/{service}/{method}" is appended by the helper.
          05 TOKULY-ACCESS-TOKEN  PIC X(512).
      *>   Bearer token, or SPACES to call without Authorization.
      *>   "TOKULY_ACCESS_TOKEN" environment is used when blank only
      *>   if the helper itself resolves it (bin/tokuly-cobol does).
          05 TOKULY-TIMEOUT-SECS  PIC 9(4) VALUE 30.
          05 TOKULY-CLIENT-NAME   PIC X(64).
      *>   Optional platform tag, e.g. "my-cobol-batch/1.0". Sent in
      *>   the User-Agent header next to "tokuly-cobol/<version>".
          05 TOKULY-TRANSPORT      PIC X(256).
      *>   Command prefix of the transport helper, e.g.
      *>   "python3 /opt/tokuly/sdk/cobol/bin/tokuly-cobol".
      *>   SPACES selects "tokuly-cobol" via PATH lookup (the helper
      *>   is directly executable: keep sdk/cobol/bin on PATH).
