# Unit tests for descriptor-driven request validation.
#
# Validation metadata comes from the generated Tokuly::Schema (derived
# from the protobuf FileDescriptorSet), so these tests exercise real IR
# field data rather than hand-written fixtures.
use strict;
use warnings;

use FindBin;
use lib "$FindBin::Bin/../lib";

use Test::More;
use JSON::PP ();

BEGIN {
    my $gen = "$FindBin::Bin/../lib/Tokuly/Schema.pm";
    unless ( -f $gen ) {
        die "generated $gen not found: run 'perl script/generate.pl' in sdk/perl first\n";
    }
}

use Tokuly::Validation;

my $SIGNIN = 'tokuly.identity.v1.SignInRequest';
my $PREFS  = 'tokuly.social.v1.UpdateFollowPrefsRequest';
my $SPACE  = 'tokuly.spaces.v1.UpdateSpaceRequest';
my $ME     = 'tokuly.identity.v1.Me';

my $signin_ok = {
    identifier => 'alice',
    password   => 'secret',
    client     => {
        platform   => 'PLATFORM_ANDROID',
        deviceName => 'Pixel 10',
        appVersion => '1.0.0',
        deviceId   => 'device-1',
        locale     => 'ja-JP',
        timeZone   => 'Asia/Tokyo',
    },
    addAccount => JSON::PP::true,
};

is_deeply( [ Tokuly::Validation::validate_message( $SIGNIN, $signin_ok ) ],
    [], 'valid nested sign-in passes' );

ok( Tokuly::Validation::assert_valid( $SIGNIN, $signin_ok ), 'assert_valid returns true' );

# --- unknown / mistyped fields ---------------------------------------------

my @errors = Tokuly::Validation::validate_message( $SIGNIN, { identifier => 'a', passwrod => 'x' } );
is( scalar @errors, 1, 'one error for unknown field' );
like( $errors[0], qr/unknown field/, 'unknown field reported' );

@errors = Tokuly::Validation::validate_message( $SIGNIN, { identifier => ['a'] } );
like( $errors[0], qr/expected scalar/, 'array for string field rejected' );

@errors = Tokuly::Validation::validate_message( $SIGNIN,
    { identifier => 'a', client => 'not-a-hash' } );
like( $errors[0], qr/expected object/, 'non-hash for message field rejected' );

@errors = Tokuly::Validation::validate_message( $SIGNIN,
    { identifier => 'a', client => { bogusField => 1 } } );
like( $errors[0], qr/unknown field/, 'unknown nested field reported' );

# --- int64 / bool / enum ----------------------------------------------------

@errors = Tokuly::Validation::validate_message( $PREFS,
    { userId => 'user-1', muted => JSON::PP::true, muteSeconds => '3600', notifyLevel => 'FOLLOW_NOTIFY_LEVEL_ALL' } );
is_deeply( \@errors, [], 'int64-as-string and enum name pass' );

@errors = Tokuly::Validation::validate_message( $PREFS, { userId => 'u', muteSeconds => 'soon' } );
like( $errors[0], qr/integer/, 'non-numeric int64 rejected' );

@errors = Tokuly::Validation::validate_message( $PREFS, { userId => 'u', notifyLevel => 'NOPE' } );
like( $errors[0], qr/unknown .*FollowNotifyLevel/, 'unknown enum value rejected' );

@errors = Tokuly::Validation::validate_message( $PREFS, { userId => 'u', notifyLevel => 2 } );
is_deeply( \@errors, [], 'enum number accepted' );

# --- repeated / timestamp ----------------------------------------------------

@errors = Tokuly::Validation::validate_message( $SPACE,
    { spaceId => 's', tags => 'study' } );
like( $errors[0], qr/expected array/, 'non-array for repeated rejected' );

@errors = Tokuly::Validation::validate_message(
    $SPACE,
    {
        spaceId     => 'space-1',
        title       => 'x',
        tags        => [ 'study', 'friends' ],
        setTags     => JSON::PP::true,
        audience    => 'SPACE_AUDIENCE_FRIENDS',
        scheduledAt => '2026-12-01T10:00:00Z',
    }
);
is_deeply( \@errors, [], 'repeated + timestamp + enum pass' );

@errors = Tokuly::Validation::validate_message( $ME, { roles => ['a'], createdAt => '2026-01-01T00:00:00Z' } );
is_deeply( \@errors, [], 'timestamp string and repeated string pass' );

# --- maps serialize as protoJSON objects -------------------------------------

@errors = Tokuly::Validation::validate_message( 'tokuly.identity.v1.Me', { features => { dark => 1 } } );
is_deeply( \@errors, [], 'map field accepts an object' );

@errors = Tokuly::Validation::validate_message( 'tokuly.identity.v1.Me', { features => ['nope'] } );
like( $errors[0] // '', qr/expected object for map/, 'map field rejects an array' );

@errors = Tokuly::Validation::validate_message( 'tokuly.identity.v1.ProfileCard', { data => { key => 'value' } } );
is_deeply( \@errors, [], 'second map field accepts an object' );

# --- fail-open behavior -------------------------------------------------------

@errors = Tokuly::Validation::validate_message( 'tokuly.unknown.v9.Nope', { anything => 1 } );
is_deeply( \@errors, [], 'unknown messages fail open' );

done_testing();
