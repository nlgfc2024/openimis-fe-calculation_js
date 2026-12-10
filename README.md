# openIMIS Frontend Calculation module
This repository holds the files of the openIMIS Frontend Calculation reference module.
It is dedicated to be deployed as a module of [openimis-fe_js](https://github.com/openimis/openimis-fe_js).

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)

## Main Menu Contributions
None

## Other Contributions
* `contract.ContractDetails.calculation`: display parameters required by multiple calculations for an object
* `policyHolder.PolicyHolderInsuree.calculation`: display parameters required by multiple calculations for an object
* `contributionPlan.ContributionPlan.calculation`: display parameters required by multiple calculations for an object
* `contributionPlan.ContributionPlan.calculationRule`: enable calculation rule selection in Contribution Plan

## Available Contribution Points
None

## Published Components
None

## Dispatched Redux Actions
* `CALCULATION_LINKEDCLASSLIST_{REQ|RESP|ERR}`, fetching linked classes to be used for fetching calculation parameters
* `CALCULATION_CALCULATIONPARAMSLIST_{REQ|RESP|ERR}`, fetching calculation parameters

## Other Modules Listened Redux Actions
None

## Other Modules Redux State Bindings
* `state.core.user`, to access user info (rights,...)

## Configurations Options
None

## Calculation parameters

The `*.calculation` contributions draw the inputs a calculation rule declares for an
object (`calculationParams`) and store their values under
`jsonExt.calculation_rule`. Each input's `relevance` (show/hide) and `condition`
(validation) are spreadsheet formulas evaluated with `hot-formula-parser`. They may use:

* `INPUT` in a `condition`, and `OBJECT` in a `relevance`: the input's own value;
* `OBJECT.<path>`: a field of the edited object, for example `OBJECT.benefitPlan.code`;
* `PARAMS.<name>`: the current value of another input of the same rule, for example
  `AND(PARAMS.tranche=1, OBJECT.benefitPlan.code="UPG")`. Numeric text, such as a
  select's stored `"1"`, counts as a number.

An input whose `relevance` is false is hidden and no longer blocks saving.

Besides `number`, `string`, `select` and `checkbox`, an input may be of type
`computed`: a read-only value shown from the formula in its default value, for example
`IF(PARAMS.tranche=2, 30, 70)`. Its value is not stored.

