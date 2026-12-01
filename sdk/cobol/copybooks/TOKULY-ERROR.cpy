      *> TOKULY-ERROR.cpy -- Connect code constants and reason values.
      *> Compare TOKULY-CONNECT-CODE / TOKULY-ERR-REASON against these;
      *> never hard-code the literals in application programs.
       01 TOKULY-CODE-CANCELLED          PIC X(32) VALUE "cancelled".
       01 TOKULY-CODE-UNKNOWN            PIC X(32) VALUE "unknown".
       01 TOKULY-CODE-INVALID-ARGUMENT   PIC X(32) VALUE "invalid_argument".
       01 TOKULY-CODE-DEADLINE-EXCEEDED  PIC X(32) VALUE "deadline_exceeded".
       01 TOKULY-CODE-NOT-FOUND         PIC X(32) VALUE "not_found".
       01 TOKULY-CODE-ALREADY-EXISTS     PIC X(32) VALUE "already_exists".
       01 TOKULY-CODE-PERMISSION-DENIED  PIC X(32) VALUE "permission_denied".
       01 TOKULY-CODE-RESOURCE-EXHAUSTED PIC X(32)
           VALUE "resource_exhausted".
       01 TOKULY-CODE-FAILED-PRECOND     PIC X(32)
           VALUE "failed_precondition".
       01 TOKULY-CODE-ABORTED            PIC X(32) VALUE "aborted".
       01 TOKULY-CODE-OUT-OF-RANGE       PIC X(32) VALUE "out_of_range".
       01 TOKULY-CODE-UNIMPLEMENTED      PIC X(32) VALUE "unimplemented".
       01 TOKULY-CODE-INTERNAL           PIC X(32) VALUE "internal".
       01 TOKULY-CODE-UNAVAILABLE        PIC X(32) VALUE "unavailable".
       01 TOKULY-CODE-DATA-LOSS          PIC X(32) VALUE "data_loss".
       01 TOKULY-CODE-UNAUTHENTICATED    PIC X(32) VALUE "unauthenticated".
