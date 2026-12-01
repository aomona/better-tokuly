use strict;
use warnings;
use ExtUtils::MakeMaker;

# The service catalog (lib/Tokuly/Catalog.pm), the descriptor-driven schema
# (lib/Tokuly/Schema.pm) and the per-service clients (lib/Tokuly/Services/*)
# are generated at build time from the compiler-validated specs in
# sdk/ir/api.json and sdk/catalog/rpcs.json. They are not committed to git:
# running Makefile.PL inside the Tokuly monorepo regenerates them first, so
# `perl Makefile.PL && make && make test` always tests the current API
# surface. Release tarballs made with `make dist` therefore already contain
# freshly generated files (via MANIFEST built after generation).
if ( -f 'script/generate.pl'
    && -f '../../catalog/rpcs.json'
    && -f '../../ir/api.json' )
{
    system( $^X, 'script/generate.pl' ) == 0
      or die "script/generate.pl failed: $?\n";
}
else {
    for my $gen (qw(lib/Tokuly/Catalog.pm lib/Tokuly/Schema.pm)) {
        -f $gen
          or die "$gen is missing: run 'perl script/generate.pl' in sdk/perl first\n";
    }
}

WriteMakefile(
    NAME             => 'Tokuly',
    VERSION_FROM     => 'lib/Tokuly.pm',
    MIN_PERL_VERSION => '5.014',
    PREREQ_PM        => {
        # Core modules only: HTTP::Tiny, JSON::PP, MIME::Base64,
        # Time::HiRes, Test::More, IO::Socket::INET, File::Temp.
    },
    TEST_REQUIRES => {
        'Test::More' => 0,
    },
    test => { TESTS => 't/*.t' },
    EXE_FILES => [],
    dist      => { COMPRESS => 'gzip -9f', SUFFIX => 'gz' },
    ABSTRACT  => 'Tokuly Connect API client (Tier 2 generated dynamic SDK)',
    AUTHOR    => 'Tokuly SDK contributors',
    LICENSE   => 'mit',
);
