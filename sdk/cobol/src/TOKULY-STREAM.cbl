      *> TOKULY-STREAM -- server-streaming Connect RPC for COBOL callers.
      *>
      *> The helper decodes Connect envelope framing incrementally and
      *> stores one file per data frame (FRAME-000001.JSON, ...) plus
      *> END.JSON in the output directory. Read the frames one file at
      *> a time: a stream is never buffered whole in memory.
      *>
      *> LINKAGE: TOKULY-CONFIG + TOKULY-STREAM-REQ in, TOKULY-RESULT out
      *> (TOKULY-FRAME-COUNT carries the decoded frame total; on an
      *> end-frame error TOKULY-CONNECT-CODE names the failure).
       IDENTIFICATION DIVISION.
       PROGRAM-ID. TOKULY-STREAM.
       ENVIRONMENT DIVISION.
       INPUT-OUTPUT SECTION.
       FILE-CONTROL.
           SELECT RESULT-FILE ASSIGN TO WS-RESULT-PATH
               ORGANIZATION IS LINE SEQUENTIAL
               FILE STATUS IS WS-FILE-STATUS.
       DATA DIVISION.
       FILE SECTION.
       FD RESULT-FILE.
       01 RESULT-LINE               PIC X(256).
       WORKING-STORAGE SECTION.
       01 WS-COMMAND                PIC X(4096).
       01 WS-RESULT-PATH            PIC X(512).
       01 WS-FILE-STATUS            PIC X(2).
       01 WS-EXIT-CODE              PIC S9(9) COMP-5 VALUE 0.
       01 WS-KEY                    PIC X(16).
       01 WS-VALUE                  PIC X(128).
       01 WS-EOF-FLAG               PIC X(1) VALUE "N".
       01 WS-TRANSPORT-CMD           PIC X(256).
       LINKAGE SECTION.
       COPY "TOKULY-CONFIG.cpy".
       COPY "TOKULY-STREAM.cpy".
       COPY "TOKULY-RESULT.cpy".
       PROCEDURE DIVISION USING TOKULY-CONFIG TOKULY-STREAM-REQ
           TOKULY-RESULT.
       MAIN SECTION.
           MOVE 0 TO TOKULY-RETURN-CODE
           MOVE 0 TO TOKULY-HTTP-STATUS TOKULY-FRAME-COUNT
           MOVE SPACES TO TOKULY-CONNECT-CODE TOKULY-ERR-REASON
           IF TOKULY-TRANSPORT EQUAL TO SPACES
               MOVE "tokuly-cobol" TO WS-TRANSPORT-CMD
           ELSE
               MOVE TOKULY-TRANSPORT TO WS-TRANSPORT-CMD
           END-IF
           MOVE SPACES TO WS-COMMAND
           STRING
               FUNCTION TRIM (WS-TRANSPORT-CMD)
               ' stream --base-url "' FUNCTION TRIM (TOKULY-BASE-URL)
               '" --service "' FUNCTION TRIM (TOKULY-STREAM-SERVICE)
               '" --method "' FUNCTION TRIM (TOKULY-STREAM-METHOD)
               '" --request-file "' FUNCTION TRIM (TOKULY-STREAM-REQFILE)
               '" --output-dir "' FUNCTION TRIM (TOKULY-STREAM-OUTDIR)
               '" --error-file "' FUNCTION TRIM (TOKULY-STREAM-ERRFILE)
               '" --result-file "' FUNCTION TRIM (TOKULY-STREAM-RESFILE)
               '" --token "' FUNCTION TRIM (TOKULY-ACCESS-TOKEN)
               '" --timeout ' TOKULY-TIMEOUT-SECS
               DELIMITED BY SIZE INTO WS-COMMAND
           END-STRING
           CALL "SYSTEM" USING WS-COMMAND RETURNING WS-EXIT-CODE
           END-CALL
      *> GnuCOBOL returns the wait status (exit * 256); other runtimes
      *> may return the plain exit code. Normalise both to 0/1/2/3.
           IF WS-EXIT-CODE GREATER THAN 255
               AND FUNCTION MOD (WS-EXIT-CODE, 256) EQUAL TO 0
               DIVIDE WS-EXIT-CODE BY 256 GIVING WS-EXIT-CODE
               END-DIVIDE
           END-IF
           MOVE WS-EXIT-CODE TO TOKULY-RETURN-CODE
           MOVE TOKULY-STREAM-RESFILE TO WS-RESULT-PATH
           OPEN INPUT RESULT-FILE
           IF WS-FILE-STATUS NOT EQUAL TO "00"
               GOBACK
           END-IF
           MOVE "N" TO WS-EOF-FLAG
           PERFORM UNTIL WS-EOF-FLAG EQUAL TO "Y"
               READ RESULT-FILE
                   AT END MOVE "Y" TO WS-EOF-FLAG
                   NOT AT END PERFORM PARSE-RESULT-LINE
               END-READ
           END-PERFORM
           CLOSE RESULT-FILE
           GOBACK.
       PARSE-RESULT-LINE SECTION.
           MOVE SPACES TO WS-KEY WS-VALUE
           UNSTRING RESULT-LINE DELIMITED BY "=" INTO WS-KEY WS-VALUE
           END-UNSTRING
           EVALUATE FUNCTION TRIM (WS-KEY)
               WHEN "STATUS"
                   COMPUTE TOKULY-HTTP-STATUS =
                       FUNCTION NUMVAL (FUNCTION TRIM (WS-VALUE))
                   END-COMPUTE
               WHEN "CODE"
                   MOVE FUNCTION TRIM (WS-VALUE) TO TOKULY-CONNECT-CODE
               WHEN "REASON"
                   MOVE FUNCTION TRIM (WS-VALUE) TO TOKULY-ERR-REASON
               WHEN "FRAMES"
                   COMPUTE TOKULY-FRAME-COUNT =
                       FUNCTION NUMVAL (FUNCTION TRIM (WS-VALUE))
                   END-COMPUTE
               WHEN OTHER
                   CONTINUE
           END-EVALUATE.
