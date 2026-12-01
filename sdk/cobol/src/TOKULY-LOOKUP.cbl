      *> TOKULY-LOOKUP -- resolve (service, method) against the generated
      *> full-coverage catalog. No hand-written service strings needed:
      *> COPY the generated TOKULY-SERVICES.cpy table and SEARCH it here.
      *>
      *> LINKAGE: LK-SERVICE-NAME / LK-METHOD-NAME in;
      *>          LK-CONNECT-PATH / LK-RPC-KIND / LK-FOUND-FLAG out.
      *> LK-FOUND-FLAG is "Y" with PATH like "/tokuly.geo.v1..."
      *> and KIND "unary" or "server_streaming", else "N".
       IDENTIFICATION DIVISION.
       PROGRAM-ID. TOKULY-LOOKUP.
       DATA DIVISION.
       WORKING-STORAGE SECTION.
       COPY "TOKULY-SERVICES.cpy".
       01 WS-IDX            PIC 9(4) VALUE 0.
       LINKAGE SECTION.
       01 LK-SERVICE-NAME   PIC X(64).
       01 LK-METHOD-NAME    PIC X(64).
       01 LK-CONNECT-PATH   PIC X(128).
       01 LK-RPC-KIND       PIC X(16).
       01 LK-FOUND-FLAG     PIC X(1).
       PROCEDURE DIVISION USING LK-SERVICE-NAME LK-METHOD-NAME
           LK-CONNECT-PATH LK-RPC-KIND LK-FOUND-FLAG.
       MAIN SECTION.
           MOVE SPACES TO LK-CONNECT-PATH LK-RPC-KIND
           MOVE "N" TO LK-FOUND-FLAG
           PERFORM VARYING WS-IDX FROM 1 BY 1
               UNTIL WS-IDX GREATER THAN TOKULY-RPC-COUNT
               IF TOKULY-ROW-SERVICE (WS-IDX) EQUAL TO LK-SERVICE-NAME
                   AND TOKULY-ROW-METHOD (WS-IDX)
                       EQUAL TO LK-METHOD-NAME
                   MOVE TOKULY-ROW-PATH (WS-IDX) TO LK-CONNECT-PATH
                   MOVE TOKULY-ROW-KIND (WS-IDX) TO LK-RPC-KIND
                   MOVE "Y" TO LK-FOUND-FLAG
                   EXIT PERFORM
               END-IF
           END-PERFORM
           GOBACK.
