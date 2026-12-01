# Descriptor-driven request validation for the Tokuly Perl SDK.
#
# Field metadata comes from the generated Tokuly::Schema (itself generated
# from the protobuf FileDescriptorSet via sdk/ir/api.json), never from
# hand-written message descriptions. Validation is structural: it checks
# protoJSON field names and basic JSON value shapes (repeated, scalar
# kinds, int64-as-string, bytes-as-base64, enums, nested messages).
# The server remains authoritative; unknown messages fail open.
package Tokuly::Validation;

use strict;
use warnings;

use Tokuly::Schema ();

# Well-known protobuf types that accept free-form protoJSON values.
my %WKT_ANY = map { $_ => 1 } qw(
  google.protobuf.Any
  google.protobuf.Struct
  google.protobuf.Value
  google.protobuf.ListValue
);

sub validate_message {
    my ( $full_name, $value ) = @_;
    my @errors;
    _check_message( $full_name, $value, $full_name, \@errors );
    return @errors;
}

sub assert_valid {
    my ( $full_name, $value ) = @_;
    my @errors = validate_message( $full_name, $value );
    if (@errors) {
        die "invalid request for $full_name: " . join( '; ', @errors ) . "\n";
    }
    return 1;
}

sub _check_message {
    my ( $full_name, $value, $path, $errors ) = @_;
    my $schema = $Tokuly::Schema::MESSAGES{$full_name};
    return unless $schema;    # fail open for messages outside the IR
    if ( ref $value ne 'HASH' ) {
        push @{$errors}, "$path: expected object for message $full_name";
        return;
    }
    my %known = map { $_ => 1 } keys %{ $schema->{fields} };
    for my $key ( sort keys %{$value} ) {
        if ( !$known{$key} ) {
            push @{$errors}, "$path.$key: unknown field for $full_name";
            next;
        }
        _check_field( $schema->{fields}{$key}, $value->{$key}, "$path.$key", $errors );
    }
}

sub _check_field {
    my ( $field, $value, $path, $errors ) = @_;
    if ( $field->{cardinality} eq 'repeated' ) {
        # Map fields are repeated message fields over a map-entry type but
        # serialize as a single protoJSON object.
        if ( $field->{kind} eq 'message'
            && $Tokuly::Schema::MESSAGES{ $field->{type} // '' }{map_entry} )
        {
            if ( ref $value ne 'HASH' ) {
                push @{$errors}, "$path: expected object for map field";
            }
            return;
        }
        if ( ref $value ne 'ARRAY' ) {
            push @{$errors}, "$path: expected array for repeated field";
            return;
        }
        my $i = 0;
        for my $item ( @{$value} ) {
            _check_scalar( $field, $item, "$path\[$i]", $errors );
            $i++;
        }
        return;
    }
    _check_scalar( $field, $value, $path, $errors );
}

sub _check_scalar {
    my ( $field, $value, $path, $errors ) = @_;
    my $kind = $field->{kind};

    if ( !defined $value ) {
        push @{$errors}, "$path: undef value for $kind field";
        return;
    }
    # JSON boolean objects (JSON::PP::Boolean, JSON::XS::Boolean,
    # Types::Serialiser::Boolean, Mojo::JSON::_Bool, ...) stringify to
    # 0/1 and are the idiomatic way to write protoJSON booleans.
    if ( $kind eq 'bool' && _is_json_bool($value) ) {
        return;
    }
    if ( ref $value ) {
        if ( $kind eq 'message' ) {
            my $type = $field->{type} // '';
            return if $WKT_ANY{$type};
            _check_message( $type, $value, $path, $errors );
            return;
        }
        push @{$errors}, "$path: expected scalar for $kind field";
        return;
    }

    if ( $kind eq 'message' ) {
        my $type = $field->{type} // '';
        if ( $type eq 'google.protobuf.Timestamp' || $type eq 'google.protobuf.Duration' ) {
            push @{$errors}, "$path: expected string for $type" if ref $value;
            return;
        }
        if ( $WKT_ANY{$type} ) {
            return;
        }
        push @{$errors}, "$path: expected object for message $type";
        return;
    }
    if ( $kind eq 'enum' ) {
        my $type = $field->{type} // '';
        if ( $value =~ /^-?\d+$/ ) {
            if ( my $enum = $Tokuly::Schema::ENUMS{$type} ) {
                my %nums = map { $_ => 1 } values %{$enum};
                push @{$errors}, "$path: unknown $type number $value"
                  unless $nums{ 0 + $value };
            }
            return;
        }
        if ( my $enum = $Tokuly::Schema::ENUMS{$type} ) {
            push @{$errors}, "$path: unknown $type value '$value'"
              unless exists $enum->{$value};
        }
        return;
    }
    if ( $kind eq 'bool' ) {
        if ( $value ne '1' && $value ne '0' && $value ne '' ) {
            push @{$errors}, "$path: expected boolean for bool field";
        }
        return;
    }
    if ( $kind eq 'string' || $kind eq 'bytes' ) {
        return;    # bytes arrive as base64 protoJSON strings; both are scalars
    }
    if ( $kind =~ /^(?:int32|int64|uint32|uint64|sint32|sint64|fixed32|fixed64|sfixed32|sfixed64)$/ ) {
        if ( $value !~ /^-?\d+$/ ) {
            push @{$errors}, "$path: expected integer string for $kind field";
        }
        return;
    }
    if ( $kind eq 'float' || $kind eq 'double' ) {
        if ( $value !~ /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/ ) {
            push @{$errors}, "$path: expected number for $kind field";
        }
        return;
    }
    return;
}

sub _is_json_bool {
    my ($value) = @_;
    return 0 unless ref $value;
    my $class = ref $value;
    return 1 if $class =~ /::Boolean$/;
    return 1 if $class =~ /::_Bool$/;
    return 0;
}

1;
