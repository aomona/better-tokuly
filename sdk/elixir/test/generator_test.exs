defmodule Tokuly.GeneratorTest do
  use ExUnit.Case, async: true

  alias Tokuly.Generator

  @sha String.duplicate("ab", 32)

  defp catalog do
    %{
      "descriptorSha256" => @sha,
      "services" => [
        %{
          "name" => "tokuly.demo.v1.WidgetService",
          "methods" => [
            %{
              "name" => "GetWidget",
              "camelName" => "getWidget",
              "fullName" => "tokuly.demo.v1.WidgetService/GetWidget",
              "path" => "/tokuly.demo.v1.WidgetService/GetWidget",
              "kind" => "unary",
              "requestType" => "tokuly.demo.v1.GetWidgetRequest",
              "responseType" => "tokuly.demo.v1.Widget"
            },
            %{
              "name" => "WatchWidgets",
              "camelName" => "watchWidgets",
              "fullName" => "tokuly.demo.v1.WidgetService/WatchWidgets",
              "path" => "/tokuly.demo.v1.WidgetService/WatchWidgets",
              "kind" => "server_streaming",
              "requestType" => "tokuly.demo.v1.WatchWidgetsRequest",
              "responseType" => "tokuly.demo.v1.Widget"
            }
          ]
        }
      ]
    }
  end

  defp ir do
    %{
      "descriptorSha256" => @sha,
      "messages" => %{
        "tokuly.demo.v1.GetWidgetRequest" => %{
          "fields" => [
            %{
              "name" => "widget_id",
              "jsonName" => "widgetId",
              "kind" => "string",
              "cardinality" => "optional"
            }
          ],
          "oneofs" => []
        }
      },
      "enums" => %{
        "tokuly.demo.v1.WidgetState" => %{
          "values" => [%{"name" => "WIDGET_STATE_ACTIVE", "number" => 1}]
        }
      }
    }
  end

  test "generates catalog, descriptors, and service modules" do
    files = Generator.generate(catalog(), ir())

    assert Map.has_key?(files, "lib/tokuly/generated/catalog.ex")
    assert Map.has_key?(files, "lib/tokuly/generated/descriptors.ex")
    assert Map.has_key?(files, "lib/tokuly/generated/services/demo_v1_widget_service.ex")

    catalog = files["lib/tokuly/generated/catalog.ex"]
    assert catalog =~ "Tokuly.Services.Demo.V1.WidgetService"
    assert catalog =~ "/tokuly.demo.v1.WidgetService/GetWidget"
    assert catalog =~ "def service_count, do: 1"

    descriptors = files["lib/tokuly/generated/descriptors.ex"]
    assert descriptors =~ "tokuly.demo.v1.GetWidgetRequest"
    assert descriptors =~ "WIDGET_STATE_ACTIVE"

    service = files["lib/tokuly/generated/services/demo_v1_widget_service.ex"]
    assert service =~ "defmodule Tokuly.Services.Demo.V1.WidgetService"
    assert service =~ "def get_widget(client, input, opts \\\\ [])"
    assert service =~ "def watch_widgets(client, input, opts \\\\ [])"
    assert service =~ "Tokuly.Client.stream"
  end

  test "generated code compiles" do
    files = Generator.generate(catalog(), ir())

    for {_path, content} <- files do
      assert {:ok, _} = Code.string_to_quoted(content)
    end
  end

  test "hash mismatch raises" do
    assert_raise ArgumentError, fn ->
      Generator.generate(catalog(), Map.put(ir(), "descriptorSha256", "nope"))
    end
  end

  test "snake collisions raise" do
    # "getURL" and "getUrl" underscore to the same snake_case name.
    assert Macro.underscore("getURL") == Macro.underscore("getUrl")

    methods = [
      %{
        "name" => "GetURL",
        "camelName" => "getURL",
        "fullName" => "s/GetURL",
        "path" => "/s/GetURL",
        "kind" => "unary",
        "requestType" => "r",
        "responseType" => "r"
      },
      %{
        "name" => "GetUrl",
        "camelName" => "getUrl",
        "fullName" => "s/GetUrl",
        "path" => "/s/GetUrl",
        "kind" => "unary",
        "requestType" => "r",
        "responseType" => "r"
      }
    ]

    [service] = catalog()["services"]
    colliding = %{catalog() | "services" => [%{service | "methods" => methods}]}

    assert_raise ArgumentError, fn -> Generator.generate(colliding, ir()) end
  end
end
