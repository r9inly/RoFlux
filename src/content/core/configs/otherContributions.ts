class Contribution {
    userId: string;
    contributionDescription: string;
    relevantPR?: string;

    constructor(userId: BigInt | number | string, contributionDescription: string, relevantPR?: string) {
        this.userId = String(userId);
        this.contributionDescription = "settings.credits.otherContributions." + contributionDescription;
        this.relevantPR = relevantPR;
    }
}

type ContributionsType = {
    [featureName: string]: {
        label: string,
        contributors: Contribution[]
    }
};

export const OTHER_CONTRIBUTIONS: ContributionsType = {};
