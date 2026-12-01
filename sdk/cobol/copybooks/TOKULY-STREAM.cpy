      *> TOKULY-STREAM.cpy -- server-streaming descriptors for TOKULY-STREAM.
      *> A server-streaming RPC delivers 0..N data frames plus one end
      *> frame. The helper decodes Connect envelope framing
      *> incrementally and stores each data frame as FRAME-nnnnnn.JSON
      *> in the output directory plus END.JSON (status ok/error). Read
      *> frames one file at a time: never buffer the whole stream.
       01 TOKULY-STREAM-REQ.
          05 TOKULY-STREAM-SERVICE  PIC X(64).
          05 TOKULY-STREAM-METHOD   PIC X(64).
          05 TOKULY-STREAM-REQFILE  PIC X(512).
          05 TOKULY-STREAM-OUTDIR   PIC X(512).
      *>   Directory receiving FRAME-000001.JSON ... and END.JSON.
          05 TOKULY-STREAM-ERRFILE  PIC X(512).
          05 TOKULY-STREAM-RESFILE  PIC X(512).
