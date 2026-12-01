\name{tokuly_client}
\alias{tokuly_client}
\title{Create a Tokuly API client}
\description{
Create a client for the Tokuly public API. Requests use the Connect JSON
protocol (\code{POST \{baseUrl\}/\{service\}/\{Method\}}).
}
\usage{
tokuly_client(base_url, access_token = NULL, client_platform = NULL,
  headers = list(), timeout = 30, http = NULL)
}
\arguments{
\item{base_url}{Base URL of the Tokuly API.}
\item{access_token}{Bearer token string, or a zero-argument function
returning one. The token is sent as \code{Authorization: Bearer <token>};
the SDK never refreshes or rotates it.}
\item{client_platform}{Optional application name sent as
\code{x-tokuly-client}.}
\item{headers}{Optional extra headers as a named list.}
\item{timeout}{Timeout in seconds.}
\item{http}{Optional custom transport \code{function(req)} returning
\code{list(status, headers, body_text)}. Used by tests to run without
network or credentials.}
}
\value{A \code{tokuly_client} object.}
\seealso{\code{\link{tokuly_service}}, \code{\link{tokuly_call}}}
