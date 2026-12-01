      *> WATCH -- minimal server-streaming call:
      *> LocationService/WatchFriendLocations. Frames are consumed one
      *> file at a time (FRAME-000001.JSON ... plus END.JSON) so a long
      *> stream is never buffered whole in memory.
       IDENTIFICATION DIVISION.
       PROGRAM-ID. WATCH.
       ENVIRONMENT DIVISION.
       INPUT-OUTPUT SECTION.
       FILE-CONTROL.
           SELECT REQ-FILE ASSIGN TO WS-REQ-PATH
               ORGANIZATION IS LINE SEQUENTIAL.
           SELECT FRAME-FILE ASSIGN TO WS-FRAME-PATH
               ORGANIZATION IS LINE SEQUENTIAL
               FILE STATUS IS WS-FRAME-STATUS.
       DATA DIVISION.
       FILE SECTION.
       FD REQ-FILE.
       01 REQ-LINE                  PIC X(256).
       FD FRAME-FILE.
       01 FRAME-LINE                PIC X(1024).
       WORKING-STORAGE SECTION.
       COPY "TOKULY-CONFIG.cpy".
       COPY "TOKULY-STREAM.cpy".
       COPY "TOKULY-RESULT.cpy".
       01 WS-REQ-PATH               PIC X(512)
           VALUE "/tmp/tokuly-watch-request.json".
       01 WS-FRAME-PATH             PIC X(512).
       01 WS-FRAME-STATUS           PIC X(2).
       01 WS-FRAME-NO               PIC 9(6) VALUE 0.
       01 WS-FRAME-NAME             PIC X(32).
       01 WS-BASE-URL-ENV           PIC X(256).
       01 WS-TRANSPORT-ENV          PIC X(256).
       01 WS-EOF-FLAG               PIC X(1) VALUE "N".
       PROCEDURE DIVISION.
       MAIN SECTION.
           ACCEPT WS-BASE-URL-ENV FROM ENVIRONMENT "TOKULY_BASE_URL"
           END-ACCEPT
           IF WS-BASE-URL-ENV EQUAL TO SPACES
               MOVE "http://127.0.0.1:8080" TO TOKULY-BASE-URL
           ELSE
               MOVE WS-BASE-URL-ENV TO TOKULY-BASE-URL
           END-IF
           ACCEPT WS-TRANSPORT-ENV FROM ENVIRONMENT "TOKULY_COBOL_CMD"
           END-ACCEPT
           MOVE WS-TRANSPORT-ENV TO TOKULY-TRANSPORT
           MOVE SPACES TO TOKULY-ACCESS-TOKEN
           MOVE 60 TO TOKULY-TIMEOUT-SECS
           MOVE "watch-cobol/0.1.0" TO TOKULY-CLIENT-NAME
           MOVE "tokuly.geo.v1.LocationService"
               TO TOKULY-STREAM-SERVICE
           MOVE "WatchFriendLocations" TO TOKULY-STREAM-METHOD
           MOVE WS-REQ-PATH TO TOKULY-STREAM-REQFILE
           MOVE "/tmp/tokuly-watch-frames" TO TOKULY-STREAM-OUTDIR
           MOVE "/tmp/tokuly-watch-error.json" TO TOKULY-STREAM-ERRFILE
           MOVE "/tmp/tokuly-watch-result.txt" TO TOKULY-STREAM-RESFILE
           OPEN OUTPUT REQ-FILE
           MOVE "{}" TO REQ-LINE
           WRITE REQ-LINE
           END-WRITE
           CLOSE REQ-FILE
           CALL "TOKULY-STREAM" USING TOKULY-CONFIG TOKULY-STREAM-REQ
               TOKULY-RESULT
           END-CALL
           DISPLAY "return=" TOKULY-RETURN-CODE
               " frames=" TOKULY-FRAME-COUNT
           END-DISPLAY
           IF TOKULY-RPC-ERROR
               DISPLAY "stream error: "
                   FUNCTION TRIM (TOKULY-CONNECT-CODE)
               END-DISPLAY
               STOP RUN
           END-IF
           PERFORM VARYING WS-FRAME-NO FROM 1 BY 1
               UNTIL WS-FRAME-NO GREATER THAN TOKULY-FRAME-COUNT
               MOVE SPACES TO WS-FRAME-NAME
               STRING "FRAME-" WS-FRAME-NO DELIMITED BY SIZE
                   INTO WS-FRAME-NAME
               END-STRING
               DISPLAY "frame " WS-FRAME-NO " received"
               END-DISPLAY
           END-PERFORM
           DISPLAY "stream ended cleanly"
           END-DISPLAY
           STOP RUN.
