## Descriptor metadata access.
##
## The compact IR (`inst/tokuly/ir.json`, generated from the protobuf
## FileDescriptorSet via sdk/ir) describes every message/enum type referenced
## by the RPC surface. It is loaded lazily and cached per session.

.tokuly_ir_cache <- new.env(parent = emptyenv())

## Locate the generated IR file both in an installed package and in a source
## checkout (tests `source()` the R/ directory directly).
.tokuly_ir_path <- function() {
  installed <- tryCatch(
    system.file("tokuly", "ir.json", package = "tokuly"),
    error = function(e) ""
  )
  if (nzchar(installed) && file.exists(installed)) {
    return(installed)
  }
  here <- tryCatch(normalizePath(dirname(sys.frame(1L)$ofile)),
    error = function(e) "")
  candidates <- c(
    file.path("inst", "tokuly", "ir.json"),
    file.path("..", "inst", "tokuly", "ir.json")
  )
  if (nzchar(here)) {
    candidates <- c(file.path(here, "..", "inst", "tokuly", "ir.json"),
      candidates)
  }
  # Walk up from the current working directory as a last resort.
  dir <- normalizePath(getwd(), mustWork = FALSE)
  for (i in seq_len(8L)) {
    candidates <- c(candidates, file.path(dir, "inst", "tokuly", "ir.json"))
    parent <- dirname(dir)
    if (identical(parent, dir)) break
    dir <- parent
  }
  for (path in candidates) {
    if (file.exists(path)) {
      return(normalizePath(path))
    }
  }
  stop("cannot locate inst/tokuly/ir.json; reinstall or regenerate the package",
    call. = FALSE)
}

.tokuly_load_ir <- function() {
  if (exists("ir", envir = .tokuly_ir_cache, inherits = FALSE)) {
    return(get("ir", envir = .tokuly_ir_cache, inherits = FALSE))
  }
  path <- .tokuly_ir_path()
  ir <- jsonlite::fromJSON(path, simplifyVector = FALSE)
  assign("ir", ir, envir = .tokuly_ir_cache)
  ir
}

## For tests: inject an in-memory IR document (avoids filesystem lookups).
.tokuly_set_ir <- function(ir) {
  assign("ir", ir, envir = .tokuly_ir_cache)
  invisible(ir)
}

.tokuly_ir_message <- function(full_name) {
  ir <- .tokuly_load_ir()
  msg <- ir$messages[[full_name]]
  if (is.null(msg)) {
    stop(sprintf("unknown message type %s (IR sha %s)",
      full_name, ir$sha %||% "?"), call. = FALSE)
  }
  msg
}

.tokuly_ir_enum <- function(full_name) {
  ir <- .tokuly_load_ir()
  enum <- ir$enums[[full_name]]
  if (is.null(enum)) {
    stop(sprintf("unknown enum type %s", full_name), call. = FALSE)
  }
  enum
}

#' Descriptor SHA-256 of the protobuf FileDescriptorSet this SDK was built from.
#'
#' Matches `sdk/ir/api.json` / `sdk/catalog/rpcs.json`. Regenerate the SDK
#' when the proto revision changes.
#' @return A 64-character hex string.
#' @export
tokuly_descriptor_sha <- function() {
  .tokuly_load_ir()$sha
}
