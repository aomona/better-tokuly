import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  EMPTY_POLL_FORM,
  type PollFormValue,
  pollFormProblem,
  rememberPoll,
  toCreatePollRequest,
} from "@tokuly/core/plans";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "#/components/button";
import { Page } from "#/components/page";
import { reasonText } from "#/lib/errors";
import { asPollViewer, showPlanError } from "../actions";
import { usePlanZone } from "../data";
import { PollForm } from "./poll-form";

/** `/plans/polls/new`: a date poll. Sent, it opens in place of the form. */
export function PollNewScreen() {
  const { t } = useTranslation("plans");
  const zone = usePlanZone();
  const queryClient = useQueryClient();
  const [value, setValue] = useState<PollFormValue>(EMPTY_POLL_FORM);
  const [tried, setTried] = useState(false);
  const problem = pollFormProblem(value, zone, Date.now());

  const create = useMutation({
    mutationFn: () =>
      asPollViewer((service) => service.createPoll(toCreatePollRequest(value, zone))),
    onSuccess: (response) => {
      const poll = response?.poll;
      if (!poll) return;
      rememberPoll(queryClient, poll);
      router.replace(`/plans/polls/${poll.shortId || poll.id}`);
    },
    onError: showPlanError,
  });

  return (
    <Page testID="poll-new">
      <PollForm
        value={value}
        onChange={setValue}
        problem={tried && problem ? (reasonText(problem, { namespace: "plans" }) ?? problem) : null}
      />
      <Button
        testID="poll-create"
        size="lg"
        block
        loading={create.isPending}
        onPress={() => {
          setTried(true);
          if (!problem) create.mutate();
        }}
      >
        {t("poll.create")}
      </Button>
    </Page>
  );
}
