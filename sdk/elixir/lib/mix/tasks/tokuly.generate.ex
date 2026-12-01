defmodule Mix.Tasks.Tokuly.Generate do
  @moduledoc """
  Regenerates the Tokuly SDK's API coverage from the shared intermediates.

  Reads `sdk/catalog/rpcs.json` and `sdk/ir/api.json` (both derived from the
  compiler-validated `FileDescriptorSet`, never `.proto` text) and rewrites
  `lib/tokuly/generated/`.

      mix tokuly.generate          # regenerate
      mix tokuly.generate --check  # fail if the committed files drifted

  The generator itself (`Tokuly.Generator`) is pure Elixir and uses the
  SDK's own JSON codec, so regeneration needs no Hex packages.
  """

  use Mix.Task

  @shortdoc "Regenerates Tokuly API coverage from sdk/catalog + sdk/ir"

  @impl Mix.Task
  def run(args) do
    {opts, _} = OptionParser.parse!(args, strict: [check: :boolean])
    project = File.cwd!()
    catalog_path = Path.expand("../catalog/rpcs.json", project)
    ir_path = Path.expand("../ir/api.json", project)
    out_dir = Path.join(project, "lib/tokuly/generated")

    catalog = read_json!(catalog_path)
    ir = read_json!(ir_path)

    Mix.shell().info("descriptor sha256: #{catalog["descriptorSha256"]}")

    files = Tokuly.Generator.generate(catalog, ir)

    if opts[:check] do
      check!(files)
    else
      write!(out_dir, files)
    end
  end

  defp read_json!(path) do
    unless File.exists?(path) do
      Mix.raise("required input not found: #{path}")
    end

    case path |> File.read!() |> Tokuly.Json.decode() do
      {:ok, decoded} -> decoded
      {:error, reason} -> Mix.raise("invalid JSON in #{path}: #{reason}")
    end
  end

  defp expected_paths(files) do
    files
    |> Map.keys()
    |> Enum.map(&Path.join(File.cwd!(), &1))
    |> MapSet.new()
  end

  defp write!(out_dir, files) do
    services_dir = Path.join(out_dir, "services")
    File.mkdir_p!(services_dir)

    for old <- Path.wildcard(Path.join(services_dir, "*.ex")) do
      File.rm!(old)
    end

    Enum.each(files, fn {relative, content} ->
      path = Path.join(File.cwd!(), relative)
      File.mkdir_p!(Path.dirname(path))
      File.write!(path, content)
    end)

    targets =
      Enum.map(files, fn {relative, _} -> Path.join(File.cwd!(), relative) end)

    # Generated files are committed post-format, so format them as part of
    # generation; --check compares against the same canonical form.
    Mix.Task.run("format", targets)

    service_count = Enum.count(files, fn {path, _} -> String.contains?(path, "/services/") end)

    Mix.shell().info(
      "wrote #{map_size(files)} files to lib/tokuly/generated (#{service_count} service modules)"
    )
  end

  defp check!(files) do
    wanted = expected_paths(files)

    stale =
      ["lib/tokuly/generated/catalog.ex", "lib/tokuly/generated/descriptors.ex"]
      |> Enum.map(&Path.join(File.cwd!(), &1))
      |> Kernel.++(Path.wildcard(Path.join(File.cwd!(), "lib/tokuly/generated/services/*.ex")))
      |> Enum.reject(&MapSet.member?(wanted, &1))

    tmp = Path.join(System.tmp_dir!(), "tokuly-generate-check")

    File.rm_rf!(tmp)

    try do
      tmp_targets =
        Enum.map(files, fn {relative, content} ->
          path = Path.join(tmp, relative)
          File.mkdir_p!(Path.dirname(path))
          File.write!(path, content)
          path
        end)

      Mix.Task.run("format", tmp_targets)

      drifted =
        Enum.filter(files, fn {relative, _} ->
          committed = Path.join(File.cwd!(), relative)

          case {File.read(committed), File.read(Path.join(tmp, relative))} do
            {{:ok, same}, {:ok, same}} -> false
            _ -> true
          end
        end)

      if stale == [] and drifted == [] do
        Mix.shell().info("generated SDK files are up to date")
      else
        for path <- stale, do: Mix.shell().error("stale file: #{path}")
        for {relative, _} <- drifted, do: Mix.shell().error("drifted file: #{relative}")
        Mix.raise("generated files drifted; run `mix tokuly.generate`")
      end
    after
      File.rm_rf!(tmp)
    end
  end
end
