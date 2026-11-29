# Test vectors

A 2048-bit RSA key made with `openssl genpkey` for these tests only, and what
OpenSSL signed with it (`openssl-signature.b64`, `follow.*`). It is public on
purpose and used nowhere else: never as a key of a server or an account.

`cavage-12-test-key.pub.pem` is the `keyId=Test` public key of
draft-cavage-http-signatures-12, Appendix C, for its test values.
