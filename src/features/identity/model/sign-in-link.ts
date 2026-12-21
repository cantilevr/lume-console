export type SignInLinkRequest = {
  email: string;
  authorization?: string | null;
};

export type SignInSearch = {
  authorization?: string;
  ended?: true;
};
