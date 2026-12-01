      *> HELLO -- minimal unary call: AuthService/GetAuthCapabilities.
      *> Compile: cobc -x -free -I copybooks -I generated
      *>            -o hello examples/HELLO.cbl src/TOKULY-CLIENT.cbl
      *>          (or compile TOKULY-CLIENT once and link).
      *> Run:     TOKULY_BASE_URL=http://127.0.0.1:8080 ./hello
       IDENTIFICATION DIVISION.
       PROGRAM-ID. HELLO.
       ENVIRONMENT DIVISION.
       INPUT-OUTPUT SECTION.
       FILE-CONTROL.
           SELECT REQ-FILE ASSIGN TO WS-REQ-PATH
               ORGANIZATION IS LINE SEQUENTIAL.
       DATA DIVISION.
       FILE SECTION.
       FD REQ-FILE.
       01 REQ-LINE                  PIC X(256).
       WORKING-STORAGE SECTION.
       COPY "TOKULY-CONFIG.cpy".
       COPY "TOKULY-REQUEST.cpy".
       COPY "TOKULY-RESULT.cpy".
       COPY "TOKULY-ERROR.cpy".
       01 WS-REQ-PATH               PIC X(512)
           VALUE "/tmp/tokuly-hello-request.json".
       01 WS-BASE-URL-ENV           PIC X(256).
       01 WS-TRANSPORT-ENV          PIC X(256).
       PROCEDURE DIVISION.
       MAIN SECTION.
           ACCEPT WS-BASE-URL-ENV FROM ENVIRONMENT "TOKULY_BASE_URL"
           END-ACCEPT
           IF WS-BASE-URL-ENV EQUAL TO SPACES
               MOVE "http://127.0.0.1:8080" TO TOKULY-BASE-URL
           ELSE
               MOVE WS-BASE-URL-ENV TO TOKULY-BASE-URL
           END-IF
      *> Transport helper: TOKULY_COBOL_CMD wins, else PATH lookup of
      *> "tokuly-cobol" (SPACES in TOKULY-TRANSPORT means PATH lookup).
           ACCEPT WS-TRANSPORT-ENV FROM ENVIRONMENT "TOKULY_COBOL_CMD"
           END-ACCEPT
           MOVE WS-TRANSPORT-ENV TO TOKULY-TRANSPORT
           MOVE SPACES TO TOKULY-ACCESS-TOKEN
           MOVE 30 TO TOKULY-TIMEOUT-SECS
           MOVE "hello-cobol/0.1.0" TO TOKULY-CLIENT-NAME
           MOVE "tokuly.identity.v1.AuthService" TO TOKULY-SERVICE-NAME
           MOVE "GetAuthCapabilities" TO TOKULY-METHOD-NAME
           MOVE WS-REQ-PATH TO TOKULY-REQUEST-FILE
           MOVE "/tmp/tokuly-hello-response.json" TO TOKULY-RESPONSE-FILE
           MOVE "/tmp/tokuly-hello-error.json" TO TOKULY-ERROR-FILE
           MOVE "/tmp/tokuly-hello-result.txt" TO TOKULY-RESULT-FILE
           MOVE SPACES TO TOKULY-HEADERS-FILE
      *> Empty unary message: the protoJSON body is exactly "{}".
           OPEN OUTPUT REQ-FILE
           MOVE "{}" TO REQ-LINE
           WRITE REQ-LINE
           END-WRITE
           CLOSE REQ-FILE
           CALL "TOKULY-CLIENT" USING TOKULY-CONFIG TOKULY-REQUEST
               TOKULY-RESULT
           END-CALL
           DISPLAY "return=" TOKULY-RETURN-CODE
               " status=" TOKULY-HTTP-STATUS
           END-DISPLAY
           IF TOKULY-OK
               DISPLAY "OK: response in /tmp/tokuly-hello-response.json"
               END-DISPLAY
           ELSE
               DISPLAY "code=" FUNCTION TRIM (TOKULY-CONNECT-CODE)
                   " reason=" FUNCTION TRIM (TOKULY-ERR-REASON)
               END-DISPLAY
               IF TOKULY-CONNECT-CODE EQUAL TO
                   TOKULY-CODE-RESOURCE-EXHAUSTED
                   DISPLAY "hint: backing off would go here"
                   END-DISPLAY
               END-IF
           END-IF
           STOP RUN.
