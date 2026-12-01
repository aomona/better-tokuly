\name{tokuly_service}
\alias{tokuly_service}
\title{Build a service object exposing every RPC as an R function}
\description{
Each RPC becomes a member function named after its snake_case method name
(e.g. \code{sign_in}). Unary members take \code{(body)}; streaming members
take \code{(body, on_message = NULL)}. Generated per-service constructors
such as \code{\link{identity_auth_service}} are thin wrappers over this
function.
}
\usage{
tokuly_service(client, service)
}
\arguments{
\item{client}{A \code{\link{tokuly_client}} object.}
\item{service}{Fully-qualified service name.}
}
\value{A \code{tokuly_service} object with one function per RPC.}
\seealso{\code{\link{tokuly_call}}, \code{\link{tokuly_services}}}
