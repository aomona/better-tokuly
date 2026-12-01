\name{tokuly_to_json_body}
\alias{tokuly_to_json_body}
\title{Validate and convert a request body to protoJSON wire shape}
\description{
Accepts snake_case or lowerCamelCase keys and returns a named list using
the protoJSON lowerCamelCase names with enums as names, 64-bit integers as
strings, bytes as base64 and Timestamps as RFC3339. Unknown fields and
oneof violations are errors.
}
\usage{
tokuly_to_json_body(message_name, body)
}
\arguments{
\item{message_name}{Fully-qualified request message name.}
\item{body}{Named list (possibly empty).}
}
\value{Named list ready for JSON encoding.}
