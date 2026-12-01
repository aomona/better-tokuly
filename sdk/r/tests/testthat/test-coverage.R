test_that("the generated registry covers the whole API surface", {
  catalog <- tokuly_test_catalog()
  expect_equal(length(.tokuly_registry), catalog$serviceCount)
  rpc_total <- sum(vapply(.tokuly_registry,
    function(s) length(s$methods), integer(1L)))
  expect_equal(rpc_total, catalog$methodCount)
  expect_equal(TOKULY_SERVICE_COUNT, catalog$serviceCount)
  expect_equal(TOKULY_RPC_COUNT, catalog$methodCount)
  expect_equal(tokuly_descriptor_sha(), catalog$descriptorSha256)

  # Every catalog entry is present with the right path and kind.
  for (service in catalog$services) {
    entry <- .tokuly_registry[[service$name]]
    expect_true(!is.null(entry), info = service$name)
    for (method in service$methods) {
      rpc <- entry$methods[[method$name]]
      expect_true(!is.null(rpc),
        info = paste(service$name, method$name))
      expect_equal(rpc$path, method$path)
      expect_equal(rpc$kind, method$kind)
      expect_equal(rpc$request, method$requestType)
      expect_equal(rpc$response, method$responseType)
    }
  }
})

test_that("every RPC is callable through service objects", {
  catalog <- tokuly_test_catalog()
  client <- tokuly_client(
    base_url = "https://api.tokuly.example",
    access_token = function() "token-123",
    http = tokuly_empty_mock()
  )
  services <- tokuly_services()
  expect_equal(nrow(services), catalog$serviceCount)
  expect_equal(sum(services$rpcs), catalog$methodCount)

  checked <- 0L
  for (name in names(.tokuly_registry)) {
    svc <- tokuly_service(client, name)
    entry <- .tokuly_registry[[name]]
    for (rpc_name in names(entry$methods)) {
      rpc <- entry$methods[[rpc_name]]
      fn <- svc[[rpc$r_name]]
      expect_true(is.function(fn), info = paste(name, rpc_name))
      if (identical(rpc$kind, "unary")) {
        resp <- fn(list())
        expect_true(is.list(resp), info = paste(name, rpc_name))
      } else {
        mock <- tokuly_mock_http(function(decoded, req) {
          list(status = 200L,
            headers = list("content-type" = "application/connect+json"),
            body_text = "{}\n")
        })
        sclient <- tokuly_client(
          base_url = "https://api.tokuly.example", http = mock)
        ssvc <- tokuly_service(sclient, name)
        out <- ssvc[[rpc$r_name]](list())
        expect_equal(out, list())
      }
      checked <- checked + 1L
    }
  }
  expect_equal(checked, catalog$methodCount)
})

test_that("generated per-service constructors resolve every service", {
  catalog <- tokuly_test_catalog()
  client <- tokuly_client(
    base_url = "https://api.tokuly.example", http = tokuly_empty_mock())
  expected <- vapply(.tokuly_registry,
    function(e) e$ctor, character(1L))
  expect_equal(length(expected), catalog$serviceCount)
  ns <- asNamespace("tokuly")
  for (ctor in expected) {
    fn <- get(ctor, envir = ns)
    expect_true(is.function(fn), info = ctor)
  }
  auth <- identity_auth_service(client)
  expect_equal(auth$service_name, "tokuly.identity.v1.AuthService")
  expect_true(is.function(auth$sign_in))
})
