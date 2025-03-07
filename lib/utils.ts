import mergeWith from "lodash/mergeWith";

const mergeCustomizer = (_destValue: unknown, srcValue: unknown) => {
  if (Array.isArray(srcValue)) return srcValue;
};

export const mergeConfigs = <TDestination, TSource = Partial<TDestination>>(
  destination: TDestination,
  source: TSource
) => mergeWith({ ...destination }, source, mergeCustomizer);

export const getPageParam = (url: string) => {
  const pageQueryParam = new URL(url).searchParams.get("page");
  if (!pageQueryParam) return;

  const parsedPage = parseInt(pageQueryParam);
  if (Number.isNaN(parsedPage)) return;

  return parsedPage;
};
