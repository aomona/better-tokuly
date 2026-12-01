\name{tokuly_service_methods}
\alias{tokuly_service_methods}
\title{List every RPC of a service}
\description{
Lists every RPC of one service with its R member name, Connect path,
streaming kind and request/response message types.
}
\usage{
tokuly_service_methods(service)
}
\arguments{
\item{service}{Fully-qualified service name.}
}
\value{A data.frame with \code{rpc}, \code{r_name}, \code{path},
\code{kind}, \code{request} and \code{response} columns.}
\seealso{\code{\link{tokuly_services}}}
