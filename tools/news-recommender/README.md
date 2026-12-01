# News recommender

An offline experiment: fine-tune a multilingual BERT ranker on news clicks and serve it as the feed's
optional reranker. Training reads two JSON files in the IDEA dataset shape (`articles.json`,
`interactions.json`); it never connects to Tokuly's database.

## Train

The data comes from `tokuly news-training-export`: only adults who consented, their latest click per
article since they said yes, a fresh random ID per reader per export, click times rounded to the UTC day.
It is still behavioural data. Keep the export and everything trained on it in a private directory outside
the repository, and never commit, upload or publish either without a separate review.

    private_root="$(mktemp -d)"
    tokuly news-training-export --out "$private_root/export"
    uv run --project tools/news-recommender --python 3.14 python tools/news-recommender/train.py \
      "$private_root/export" --dataset-source tokuly-opt-in-export --output "$private_root/model"

`train.py --help` lists the knobs (`--cpu`, `--model-revision`, sample sizes). Trainer picks CUDA, Apple MPS
or the CPU. The base model is pinned to a Hub commit; the revision is recorded in `metrics.json` with the
`--dataset-source` label, which the script does not verify.

The public benchmark is the same command on a checkout of
[Informfully/Datasets](https://github.com/Informfully/Datasets) (`IDEA/dataset`,
`--dataset-source informfully-idea`). IDEA is English UK news: its numbers say nothing about Japanese
feeds. Never mix the two sources in one run.

## Evaluate

`train.py` validates on the interactions after one global time cutoff, against sampled unseen articles from
the newest-articles pool, and reports Recall@10, MRR and NDCG@10 next to the feed's deterministic score.
`evaluate_serving.py <dataset> <model>` replays the serving shape instead: the feed order with its random
slots, then the rerank window. Both are offline approximations, not quality claims: the export's catalog is
only the clicked articles, and visibility filters and same-day ordering are not reproduced.

## Serve

Weights never go into the repository or an image:

    uv run --project tools/news-recommender --extra export --python 3.14 python tools/news-recommender/export_onnx.py \
      --model-dir "$private_root/model" --output <models dir>/news-ranker/<run>

The output holds `model.onnx`, `tokenizer.json` and `manifest.json` (feature schema and checksums). The
server ranks with it only when both `TOKULY_NEWS_RANKER_MODEL_DIR` and `TOKULY_NEWS_RANKER_MODEL_SHA256`
(`model_sha256` from the manifest) are set, so a swapped file is refused. ONNX Runtime is loaded from
`TOKULY_NEWS_RANKER_ONNXRUNTIME`; it runs on the GPU when that build has CUDA, otherwise on the CPU, and
the log says which. To check an artifact:

    TOKULY_TEST_ONNXRUNTIME=<libonnxruntime.so> TOKULY_NEWS_RANKER_TEST_DIR=<run> TOKULY_NEWS_RANKER_TEST_SHA256=<sha> \
      cargo test -p tokuly-feed --lib a_trained_artifact -- --ignored --nocapture

## Licences

Informfully/Datasets is MIT and the [IDEA paper](https://ceur-ws.org/Vol-3898/paper1.pdf) CC BY 4.0: credit
both when reusing them. The base model,
[google-bert/bert-base-multilingual-cased](https://huggingface.co/google-bert/bert-base-multilingual-cased),
is Apache-2.0. The model sees outlet, category and article age only, never titles, URLs or account IDs.
