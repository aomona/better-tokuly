      *> TOKULY-RESULT.cpy -- outcome of TOKULY-CLIENT / TOKULY-STREAM.
      *> Nothing is lost on the wire: HTTP status, Connect code and
      *> message, the x-tokuly-error reason, and non-JSON raw bodies
      *> are kept. The full documents stay in RESPONSE/ERROR files;
      *> this record carries the machine-readable summary.
       01 TOKULY-RESULT.
          05 TOKULY-RETURN-CODE   PIC S9(4) COMP VALUE 0.
             88 TOKULY-OK              VALUE 0.
             88 TOKULY-USAGE-ERROR     VALUE 1.
             88 TOKULY-RPC-ERROR       VALUE 2.
             88 TOKULY-TRANSPORT-ERROR VALUE 3.
          05 TOKULY-HTTP-STATUS   PIC 9(3) VALUE 0.
          05 TOKULY-CONNECT-CODE  PIC X(32).
      *>   Connect error code ("resource_exhausted", ...), SPACES when
      *>   the call succeeded. Compare with TOKULY-CODE-* constants.
          05 TOKULY-ERR-REASON    PIC X(64).
      *>   Machine-readable x-tokuly-error header ("RATE_LIMITED"...),
      *>   SPACES when the server sent none.
          05 TOKULY-FRAME-COUNT   PIC 9(6) VALUE 0.
      *>   Set by TOKULY-STREAM only: decoded data frames.
