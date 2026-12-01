# Base class for generated Tokuly service clients.
#
# Generated subclasses (Tokuly::Services::...) inherit from this and expose
# one snake_case method per RPC. This base class additionally accepts
# lowerCamelCase and PascalCase spellings via AUTOLOAD/can so callers can
# use whichever spelling matches their codebase.
package Tokuly::Service;

use strict;
use warnings;

use Tokuly::Catalog ();

our $AUTOLOAD;

sub new {
    my ( $class, $client ) = @_;
    die "client is required" unless $client;
    return bless { client => $class->_check_client($client) }, $class;
}

sub _check_client { return $_[1]; }

sub client { return $_[0]->{client}; }

sub service_name {
    die "service_name() must be implemented by subclasses";
}

# Low-level unary call through this service object.
sub call {
    my ( $self, $method, $request, %opts ) = @_;
    return $self->{client}->call( $self->service_name, $method, $request, %opts );
}

# Low-level server-streaming call through this service object.
sub call_stream {
    my ( $self, $method, $request, %opts ) = @_;
    return $self->{client}->call_stream( $self->service_name, $method, $request, %opts );
}

sub _resolve {
    my ( $self, $name ) = @_;
    return Tokuly::Catalog::normalize_method( $self->service_name, $name );
}

sub AUTOLOAD {
    my ( $self, @args ) = @_;
    my $name = $AUTOLOAD;
    $name =~ s/.*:://;
    return if $name eq 'DESTROY';
    my $canonical = $self->_resolve($name);
    die "unknown method '$name' for service " . $self->service_name . "\n"
      unless defined $canonical;
    my $info = Tokuly::Catalog::method_info( $self->service_name, $canonical );
    if ( $info->{kind} eq 'unary' ) {
        return $self->call( $canonical, @args );
    }
    return $self->call_stream( $canonical, @args );
}

sub can {
    my ( $self, $name ) = @_;
    my $code = $self->SUPER::can($name);
    return $code if $code;
    my $service = eval { $self->service_name };
    return undef unless defined $service;
    my $canonical = Tokuly::Catalog::normalize_method( $service, $name );
    return undef unless defined $canonical;
    my $info = Tokuly::Catalog::method_info( $service, $canonical );
    my $kind = $info->{kind};
    if ( $kind eq 'unary' ) {
        return sub { my ( $s, @a ) = @_; return $s->call( $canonical, @a ); };
    }
    return sub { my ( $s, @a ) = @_; return $s->call_stream( $canonical, @a ); };
}

sub DESTROY { }

1;
