## protoJSON serialization with descriptor-driven validation.
##
## R callers build request bodies as named lists using either the protoJSON
## lowerCamelCase names (`spaceId`) or the idiomatic R snake_case names
## (`space_id`). This module validates the body against the generated message
## metadata and converts it to the exact protoJSON wire shape:
##
## - lowerCamelCase field names,
## - enums as their string names,
## - int64/uint64 as strings,
## - bytes as base64,
## - google.protobuf.Timestamp as RFC3339,
## - nested messages recursively,
## - real `oneof` groups with at most one member set.

## Convert one scalar R value to its protoJSON scalar wire form.
.tokuly_wire_scalar <- function(kind, type_name, value, what) {
  if (kind == "string") {
    if (!is.character(value) || length(value) != 1L || is.na(value)) {
      stop(sprintf("field %s: expected a string", what), call. = FALSE)
    }
    return(jsonlite::unbox(value))
  }
  if (kind == "bool") {
    if (!is.logical(value) || length(value) != 1L || is.na(value)) {
      stop(sprintf("field %s: expected TRUE/FALSE", what), call. = FALSE)
    }
    return(jsonlite::unbox(value))
  }
  if (kind %in% c("int32", "uint32")) {
    if (!(is.numeric(value) || is.integer(value)) ||
        length(value) != 1L || is.na(value)) {
      stop(sprintf("field %s: expected an integer", what), call. = FALSE)
    }
    return(jsonlite::unbox(as.integer(value)))
  }
  if (kind %in% c("int64", "uint64")) {
    # protoJSON mandates strings for 64-bit integers.
    if (is.character(value) && length(value) == 1L && !is.na(value)) {
      if (!grepl("^-?[0-9]+$", value, perl = TRUE)) {
        stop(sprintf("field %s: invalid 64-bit integer string", what),
          call. = FALSE)
      }
      return(jsonlite::unbox(value))
    }
    if ((is.numeric(value) || is.integer(value)) &&
        length(value) == 1L && !is.na(value)) {
      if (abs(value) >= 2^53) {
        warning(sprintf(
          "field %s: magnitude exceeds 2^53; pass a string to keep precision",
          what), call. = FALSE)
      }
      return(jsonlite::unbox(.tokuly_int_to_string(value)))
    }
    stop(sprintf(
      "field %s: expected an integer or integer string", what), call. = FALSE)
  }
  if (kind == "double") {
    if (!(is.numeric(value)) || length(value) != 1L || is.na(value)) {
      stop(sprintf("field %s: expected a number", what), call. = FALSE)
    }
    return(jsonlite::unbox(as.numeric(value)))
  }
  if (kind == "bytes") {
    if (is.raw(value)) {
      return(jsonlite::unbox(jsonlite::base64_enc(value)))
    }
    if (is.character(value) && length(value) == 1L && !is.na(value)) {
      if (!.tokuly_is_base64(value)) {
        # Validate by decoding; jsonlite tolerates missing padding, so be
        # strict about the alphabet here and let decode catch the rest.
        stop(sprintf("field %s: invalid base64 bytes", what), call. = FALSE)
      }
      invisible(tryCatch(jsonlite::base64_dec(value),
        error = function(e) stop(sprintf(
          "field %s: invalid base64 bytes", what), call. = FALSE)))
      return(jsonlite::unbox(value))
    }
    stop(sprintf(
      "field %s: expected a raw vector or base64 string", what),
      call. = FALSE)
  }
  if (kind == "enum") {
    enum <- .tokuly_ir_enum(type_name)
    if (is.character(value) && length(value) == 1L && !is.na(value)) {
      if (is.null(enum[[value]])) {
        stop(sprintf("field %s: unknown %s value %s",
          what, type_name, value), call. = FALSE)
      }
      return(jsonlite::unbox(value))
    }
    if ((is.numeric(value) || is.integer(value)) &&
        length(value) == 1L && !is.na(value)) {
      hit <- names(enum)[vapply(enum,
        function(n) identical(as.numeric(n), as.numeric(value)), logical(1L))]
      if (length(hit) == 0L) {
        stop(sprintf("field %s: unknown %s number %s",
          what, type_name, value), call. = FALSE)
      }
      return(jsonlite::unbox(hit[[1L]]))
    }
    stop(sprintf("field %s: expected an enum name or number", what),
      call. = FALSE)
  }
  if (kind == "message") {
    if (identical(type_name, "google.protobuf.Timestamp")) {
      return(jsonlite::unbox(.tokuly_to_timestamp(value, what)))
    }
    if (!.tokuly_is_object(value)) {
      stop(sprintf("field %s: expected a named list", what), call. = FALSE)
    }
    return(.tokuly_wire_message(type_name, value, what))
  }
  stop(sprintf("field %s: unsupported kind %s", what, kind), call. = FALSE)
}

.tokuly_empty_object <- function() {
  # A *named* empty list serializes as `{}` (protoJSON message) rather than
  # `[]` (protoJSON array) under jsonlite.
  structure(list(), names = character(0L))
}

## Convert a named list into a protoJSON object for `message_name`.
.tokuly_wire_message <- function(message_name, body, what = message_name) {
  if (is.null(body) || (is.list(body) && length(body) == 0L)) {
    return(.tokuly_empty_object())
  }
  if (!.tokuly_is_object(body)) {
    stop(sprintf("%s: expected a named list", what), call. = FALSE)
  }
  meta <- .tokuly_ir_message(message_name)
  fields <- meta$f
  # Index metadata by both protoJSON (lowerCamelCase) and proto (snake_case).
  by_json <- list()
  by_proto <- list()
  for (f in fields) {
    by_json[[f[[1L]]]] <- f
    by_proto[[f[[2L]]]] <- f
  }
  out <- list()
  seen_oneof_members <- character(0L)
  for (key in names(body)) {
    value <- body[[key]]
    f <- by_json[[key]]
    if (is.null(f)) {
      f <- by_proto[[key]]
    }
    if (is.null(f)) {
      stop(sprintf("%s: unknown field '%s' for message %s",
        what, key, message_name), call. = FALSE)
    }
    json_name <- f[[1L]]
    kind <- f[[3L]]
    card <- f[[4L]]
    type_name <- f[[5L]]
    if (is.null(value)) {
      next  # NULL means "field not set" in proto3.
    }
    if (identical(card, "repeated")) {
      items <- if (.tokuly_is_object(value)) list(value) else value
      if (!is.list(items) && !is.atomic(items)) {
        stop(sprintf("field %s: expected a list for repeated field",
          json_name), call. = FALSE)
      }
      if (is.atomic(items) && kind %in% c("message")) {
        stop(sprintf("field %s: expected a list of named lists",
          json_name), call. = FALSE)
      }
      seq <- if (is.atomic(items) && !is.list(items)) {
        as.list(items)
      } else {
        items
      }
      # jsonlite keeps raw vectors atomic; bytes-as-raw repeated items work.
      if (is.raw(value)) {
        seq <- list(value)
      }
      out[[json_name]] <- lapply(seq, function(item) {
        .tokuly_wire_scalar(kind, type_name, item,
          paste0(what, ".", json_name))
      })
      seen_oneof_members <- c(seen_oneof_members, json_name)
      next
    }
    out[[json_name]] <- .tokuly_wire_scalar(
      kind, type_name, value, paste0(what, ".", json_name))
    seen_oneof_members <- c(seen_oneof_members, json_name)
  }
  # Enforce real oneof groups: at most one member may be set.
  for (group in meta$oneofs) {
    hit <- intersect(group, seen_oneof_members)
    if (length(hit) > 1L) {
      stop(sprintf(
        "%s: oneof violation, only one of (%s) may be set; got (%s)",
        what, paste(group, collapse = ", "), paste(hit, collapse = ", ")),
        call. = FALSE)
    }
  }
  out
}

#' Validate and convert a request body to protoJSON wire shape.
#'
#' Accepts snake_case or lowerCamelCase keys and returns a named list using
#' the protoJSON lowerCamelCase names with enums as names, 64-bit integers
#' as strings, bytes as base64 and Timestamps as RFC3339. Unknown fields and
#' oneof violations are errors.
#'
#' @param message_name Fully-qualified request message name.
#' @param body Named list (possibly empty).
#' @return Named list ready for JSON encoding.
#' @export
tokuly_to_json_body <- function(message_name, body) {
  if (is.null(body)) {
    body <- list()
  }
  .tokuly_wire_message(message_name, body)
}
