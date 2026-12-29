"use client";

import { Notice } from "@/components/common/States";
import type { useTradeBlock } from "@/lib/tradeBlock";

/** One plain notice in place of the Book, List and Offer buttons, with the API's own words. */
export function TradeBlockNotice({
  block,
}: {
  block: NonNullable<ReturnType<typeof useTradeBlock>>;
}): JSX.Element {
  return (
    <div data-testid="trade-block">
      <Notice tone="warning">
        <p>{block.text}</p>
      </Notice>
    </div>
  );
}
