# Iterator over collected server-streaming messages.
#
# The client decodes the Connect envelope stream incrementally while the
# HTTP body arrives (see Tokuly::Client "on_message"). This class is the
# buffered convenience view: "next" yields one message hashref at a time
# and returns undef at the end.
package Tokuly::Stream;

use strict;
use warnings;

sub new {
    my ( $class, $messages ) = @_;
    return bless {
        messages => [ @{ $messages // [] } ],
        index    => 0,
    }, $class;
}

sub next {
    my ($self) = @_;
    return undef if $self->{index} >= @{ $self->{messages} };
    return $self->{messages}[ $self->{index}++ ];
}

sub all {
    my ($self) = @_;
    return @{ $self->{messages} };
}

sub count {
    my ($self) = @_;
    return scalar @{ $self->{messages} };
}

1;
