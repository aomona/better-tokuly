# Coverage and consistency tests for the generated Perl SDK surface.
#
# Verifies against sdk/catalog/rpcs.json (the machine-readable RPC index)
# that every service and every RPC is reachable: service class loading,
# canonical + alias method resolution, Connect paths, streaming kinds,
# and descriptor hash agreement between generator input and output.
use strict;
use warnings;

use FindBin;
use lib "$FindBin::Bin/lib";
use lib "$FindBin::Bin/../lib";

use Test::More;
use JSON::PP ();

BEGIN {
    my $gen = "$FindBin::Bin/../lib/Tokuly/Catalog.pm";
    unless ( -f $gen ) {
        die "generated $gen not found: run 'perl script/generate.pl' in sdk/perl first\n";
    }
}

use Tokuly::Catalog;
use Tokuly::Client;

my $SDK_ROOT = "$FindBin::Bin/../..";

sub slurp_json {
    my ($path) = @_;
    open my $fh, '<:raw', $path or die "cannot open $path: $!";
    local $/;
    my $raw = <$fh>;
    close $fh;
    return JSON::PP->new->utf8->decode($raw);
}

my $catalog = slurp_json("$SDK_ROOT/catalog/rpcs.json");
my $ir      = slurp_json("$SDK_ROOT/ir/api.json");

is( $Tokuly::Catalog::SERVICE_COUNT, $catalog->{serviceCount}, 'service count matches catalog' );
is( $Tokuly::Catalog::METHOD_COUNT,  $catalog->{methodCount},  'method count matches catalog' );
is( $Tokuly::Catalog::DESCRIPTOR_SHA256, $catalog->{descriptorSha256}, 'catalog sha matches rpcs.json' );
is( $Tokuly::Catalog::DESCRIPTOR_SHA256, $ir->{descriptorSha256},      'catalog sha matches IR' );

my %by_name = map { $_->{name} => $_ } @{ $catalog->{services} };
is( scalar( Tokuly::Catalog::service_names() ), scalar( keys %by_name ), 'all services present' );

my ( $unary, $streaming ) = ( 0, 0 );
my $checked = 0;

for my $svc ( @{ $catalog->{services} } ) {
    my $name = $svc->{name};
    my $info = Tokuly::Catalog::service_info($name);
    ok( $info, "service info: $name" );
    my $class = Tokuly::Catalog::service_class($name);
    ok( $class, "service class: $name" );

    my $path = $class;
    $path =~ s{::}{/}g;
    $path .= '.pm';
    { local $@; eval { require $path; 1 } or die $@; }
    if ( $checked++ < 3 ) {
        pass("require $path");
    }

    ok( $class->isa('Tokuly::Service'), "$class isa Tokuly::Service" );
    is( $class->service_name, $name, "$class service_name" );

    my $methods = $info->{methods};
    is( scalar( keys %{$methods} ), scalar( @{ $svc->{methods} } ), "$name method count" );

    for my $m ( @{ $svc->{methods} } ) {
        my $minfo = $methods->{ $m->{name} };
        ok( $minfo, "$name/$m->{name} in catalog" );
        is( $minfo->{path}, $m->{path}, "$name/$m->{name} path" );
        is( $minfo->{kind}, $m->{kind}, "$name/$m->{name} kind" );
        like( $minfo->{path}, qr{^/\Q$name\E/\Q$m->{name}\E$}, "$name/$m->{name} path shape" );

        # All three spellings resolve to the canonical method.
        for my $spelling ( $m->{name}, $m->{camelName} ) {
            is( Tokuly::Catalog::normalize_method( $name, $spelling ), $m->{name},
                "$name spelling $spelling resolves" );
        }
        my $snake = $minfo->{snake};
        is( Tokuly::Catalog::normalize_method( $name, $snake ), $m->{name},
            "$name spelling $snake resolves" );

        # The generated class exposes the snake_case method.
        ok( $class->can($snake), "$class->$snake exists" );

        if ( $m->{kind} eq 'unary' ) { $unary++ }
        else                         { $streaming++ }
        $checked++;
    }
}

my ( $want_unary, $want_streaming ) = ( 0, 0 );
for my $svc ( @{ $catalog->{services} } ) {
    for my $m ( @{ $svc->{methods} } ) {
        if ( $m->{kind} eq 'unary' ) { $want_unary++ }
        else                         { $want_streaming++ }
    }
}
is( $unary,     $want_unary,     'unary rpc count matches catalog' );
is( $streaming, $want_streaming, 'non-unary rpc count matches catalog' );

# Spot-check the streaming RPCs route through call_stream on the class.
for my $svc_name (qw(tokuly.geo.v1.LocationService tokuly.media.v1.MediaService tokuly.social.v1.FriendService)) {
    my $class = Tokuly::Catalog::service_class($svc_name);
    for my $snake ( map { Tokuly::Catalog::service_info($svc_name)->{methods}{$_}{snake} }
        Tokuly::Catalog::streaming_methods($svc_name) )
    {
        ok( $class->can($snake), "$class streaming method $snake" );
    }
}

done_testing();
