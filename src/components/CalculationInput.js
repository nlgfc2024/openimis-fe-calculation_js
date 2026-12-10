import { Checkbox, FormControlLabel, Grid } from "@material-ui/core";
import { decodeId, formatMessage, NumberInput, SelectInput, TextInput } from "@openimis/fe-core";
import { Parser } from "hot-formula-parser";
import React, { Component } from "react";
import { connect } from "react-redux";
import { bindActionCreators } from "redux";
import { fetchCalculationParamsList, fetchLinkedClassList } from "../actions";
import {
    BOOLEAN_TRUE,
    CALCULATION_RULE,
    COMPUTED_INPUT_TYPE,
    INPUT_VARIABLE_NAME,
    JSON_EXT,
    OBJECT_FIELD_PATH_REGEX,
    OBJECT_FIELD_PATH_SEPARATOR,
    OBJECT_VARIABLE_NAME,
    PARAMS_PATH_REGEX,
    PARAMS_VARIABLE_NAME,
    RIGHT_READ,
    VARIABLE_NAME_SEPARATOR
} from "../constants";
import { toFormulaValue } from "../utils";


class CalculationInput extends Component {
    state = {
        isEntityReady: false,
        fetchedCalculationParamsList: false,
        calculationParamsListRequestLabels: [],
        calculationParamsList: [],
        jsonExtValid: {},
        requiredValid: {}
    }

    componentDidMount() {
        this.props.fetchLinkedClassList(this.props.className);
        this.setIsEntityReady();
    }

    componentDidUpdate(prevProps, prevState, snapshot) {        
        if (
            prevProps.entity !== this.props.entity ||
            prevProps.linkedClassList !== this.props.linkedClassList
        ) {
            this.setIsEntityReady(prevProps);
        } else if (
            !!this.state.isEntityReady &&
            !this.state.fetchedCalculationParamsList
        ) {
            this.getCalculationParamsList();
        } else if (
            prevProps.calculationParamsList !== this.props.calculationParamsList &&
            !!this.props.calculationParamsList.length &&
            !!this.props.calculationParamsListRequestLabel &&
            this.state.calculationParamsListRequestLabels.includes(
                this.props.calculationParamsListRequestLabel
            )
        ) {
            this.setState(
                (_, props) => ({
                    calculationParamsList: props.calculationParamsList,
                }),
                () => !this.props.readOnly && this.setDefaultValue()
            );
        } else if (
            prevProps.calculationParamsList.length > 0 &&
            this.props.calculationParamsList.length == 0 
        ) {
            /* 
                additional 'if' statemt when have previous calcrule 
                with params > 0 and current calcrule has a 
                number of available parameter = 0 
            */
            this.setState(
                (_, props) => ({
                    calculationParamsList: props.calculationParamsList,
                }),
                () => !this.props.readOnly && this.setDefaultValue()
            );
        }

        if (this.props?.periodicity &&
            prevProps.periodicity !== this.props.periodicity
        ) {
            this.setState({
                requiredValid: {}
            });
        }

        if (
            prevState.jsonExtValid !== this.state.jsonExtValid &&
            !!this.props.setJsonExtValid
        ) {
            const isJsonExtValid = Object.keys(this.state.jsonExtValid)
                .map((key) => this.state.jsonExtValid[key])
                .every((valid) => valid === true);
            this.props.setJsonExtValid(isJsonExtValid);
        }

        if (
            prevState.requiredValid !== this.state.requiredValid &&
            !!this.props.setRequiredValid
        ) {
            const isRequiredValid = Object.keys(this.state.requiredValid)
                .map((key) => this.state.requiredValid[key])
                .every((valid) => valid === true);
            this.props.setRequiredValid(isRequiredValid);
        }
    }

    setIsEntityReady = (prevProps = null) => {
        let isEntityReady = false;
        let refetchCalculationParamsList = false;
        let linkedClassListFiltered = this.props.linkedClassList.filter(item => item !== "ContentType");
        if (!!this.props.entity && !!this.props.linkedClassList.length) {
            isEntityReady = true;
            linkedClassListFiltered.forEach((linkedClassName) => {
                const linkedClassKey = Object.keys(this.props.entity).find(
                    (k) => k.toLowerCase() === linkedClassName.toLowerCase()
                );
                if (!!this.props.entity[linkedClassKey]) {
                    if (
                        !!prevProps &&
                        !!prevProps.entity &&
                        JSON.stringify(prevProps.entity[linkedClassKey]) !==
                            JSON.stringify(this.props.entity[linkedClassKey])
                    ) {
                        refetchCalculationParamsList = true;
                    }
                }
            });
        }
        this.setState(
            refetchCalculationParamsList
                ? { isEntityReady: true, fetchedCalculationParamsList: false }
                : { isEntityReady }
        );
    }

    getCalculationParamsList = () => {
        const calculationParamsListRequestLabels = [];
        this.props.linkedClassList.forEach((linkedClassName) => {
            const instance = this.props.entity[
                Object.keys(this.props.entity).find((k) => k.toLowerCase() === linkedClassName.toLowerCase())
            ];
            if (!!instance && !!instance.id) {
                let instanceId;
                try {
                    instanceId = decodeId(instance.id);
                } catch (error) {
                    instanceId = instance.id;
                }
                calculationParamsListRequestLabels.push(
                    `${this.props.className}-${linkedClassName}-${instanceId}`
                );
                this.props.fetchCalculationParamsList(
                    this.props.className,
                    linkedClassName,
                    instanceId
                );
            }
        });
        this.setState({
            fetchedCalculationParamsList: true,
            calculationParamsListRequestLabels
        });
    }

    setDefaultValue = () => {
        const defaultValue = !!this.props.value ? JSON.parse(this.props.value) : { [CALCULATION_RULE]: {} };
        if (!defaultValue.hasOwnProperty(CALCULATION_RULE)) {
            defaultValue[CALCULATION_RULE] = {};
        }
        let applyDefaultValue = false;
        this.state.calculationParamsList.forEach((input) => {
            // A computed input's default value is its formula, and its value is never stored.
            if (input.type === COMPUTED_INPUT_TYPE) return;
            if (!defaultValue[CALCULATION_RULE].hasOwnProperty(input.name)) {
                applyDefaultValue = true;
                switch (input.type) {
                    case "number":
                    case "string":
                        defaultValue[CALCULATION_RULE][input.name] = input.defaultValue;
                        break;
                    case "select":
                        defaultValue[CALCULATION_RULE][input.name] = parseInt(input.defaultValue);
                        break;
                    case "checkbox":
                        defaultValue[CALCULATION_RULE][input.name] = input.defaultValue.toLowerCase() == BOOLEAN_TRUE;
                        break;
                }
            }
        });
        if (applyDefaultValue) {
            this.props.onChange(JSON_EXT, JSON.stringify(defaultValue));
        }
    }

    updateValue = (inputName, inputValue) => {
        const value = !!this.props.value && JSON.parse(this.props.value);
        if (!!value) {
            value[CALCULATION_RULE][inputName] = inputValue;
            this.props.onChange(JSON_EXT, JSON.stringify(value));
        }
    }

    required = (inputName, inputValue, required) => {
        if(!!required) {
            const isValid = !!Number(inputValue);
            if (this.state.requiredValid[inputName] !== isValid) {
                this.setState((state) => ({
                    requiredValid: {
                        ...state.requiredValid,
                        [inputName]: isValid
                    }
                }));
            }
        }
        return required;
    }

    /**
     * Evaluate a formula with hot-formula-parser. Besides Excel functions it may use
     * OBJECT.<path>, a field of the edited entity (e.g. OBJECT.benefitPlan.code), and
     * PARAMS.<name>, the current value of another parameter of the same rule.
     * ownVariableName/ownValue set the input's own value (INPUT or OBJECT).
     */
    parseFormula = (formula, ownVariableName = null, ownValue = null) => {
        const parser = new Parser();
        let expression = String(formula);
        (expression.match(OBJECT_FIELD_PATH_REGEX) || [])
            .filter((objectFieldPath) => objectFieldPath.includes(OBJECT_FIELD_PATH_SEPARATOR))
            .forEach((objectFieldPath) => {
                const objectFieldPathSplit = objectFieldPath.split(OBJECT_FIELD_PATH_SEPARATOR);
                objectFieldPathSplit.shift();
                const variableName = objectFieldPathSplit.join(VARIABLE_NAME_SEPARATOR).toUpperCase();
                expression = expression.replace(objectFieldPath, variableName);
                let variableValue = this.props.entity;
                objectFieldPathSplit.forEach((objectField) => {
                    variableValue =
                        !!variableValue && variableValue[objectField] !== null
                            ? variableValue[objectField]
                            : null;
                });
                parser.setVariable(variableName, variableValue);
            });
        const params = this.currentParams();
        (expression.match(PARAMS_PATH_REGEX) || []).forEach((paramPath) => {
            const paramName = paramPath.split(OBJECT_FIELD_PATH_SEPARATOR)[1];
            const variableName = `${PARAMS_VARIABLE_NAME}${VARIABLE_NAME_SEPARATOR}${paramName}`.toUpperCase();
            expression = expression.replace(paramPath, variableName);
            parser.setVariable(variableName, toFormulaValue(params[paramName]));
        });
        if (!!ownVariableName) {
            parser.setVariable(ownVariableName, ownValue);
        }
        return parser.parse(expression);
    }

    currentParams = () => {
        try {
            return (!!this.props.value && JSON.parse(this.props.value)[CALCULATION_RULE]) || {};
        } catch (error) {
            return {};
        }
    }

    error = (inputName, inputValue, inputCondition) => {
        let isValid = true;
        if (!!inputCondition) {
            const result = this.parseFormula(inputCondition, INPUT_VARIABLE_NAME, inputValue);
            isValid = !!result && result.error === null && !!result.result;
        }
        if (this.state.jsonExtValid[inputName] !== isValid) {
            this.setState((state) => ({
                jsonExtValid: {
                    ...state.jsonExtValid,
                    [inputName]: isValid
                }
            }));
        }
        return !isValid && formatMessage(this.props.intl, "calculation", "validationFailed");
    }

    // A hidden input cannot be corrected, so it must not block saving.
    clearValidity = (inputName) => {
        if (this.state.jsonExtValid[inputName] === false || this.state.requiredValid[inputName] === false) {
            this.setState((state) => ({
                jsonExtValid: { ...state.jsonExtValid, [inputName]: true },
                requiredValid: state.requiredValid.hasOwnProperty(inputName)
                    ? { ...state.requiredValid, [inputName]: true }
                    : state.requiredValid,
            }));
        }
    }

    relevance = (inputValue, inputRelevance) => {
        const relevance = String(inputRelevance).trim();
        if (relevance.toLowerCase() === BOOLEAN_TRUE) {
            return true;
        }
        const result = this.parseFormula(relevance, OBJECT_VARIABLE_NAME, inputValue);
        return !!result && result.error === null && !!result.result;
    }

    computedValue = (formula) => {
        const result = this.parseFormula(formula);
        if (!result || result.error !== null || result.result === null || result.result === undefined) {
            return "";
        }
        return String(result.result);
    }

    inputs = () => {
        const { intl, rights, requiredRights, readOnly = false } = this.props;
        const { fetchedCalculationParamsList, calculationParamsList } = this.state;
        const inputs = [];
        const value = !!this.props.value
            ? JSON.parse(this.props.value)[CALCULATION_RULE]
            : null;
        fetchedCalculationParamsList &&
            calculationParamsList.forEach((input) => {
                if (
                    !!rights &&
                    !!input.rights &&
                    !!input.rights[RIGHT_READ]
                ) {
                    const readRight = input.rights[RIGHT_READ];
                    
                    // Check if rights includes the readRight (single or in list)
                    const hasReadAccess = Array.isArray(rights)
                        ? Array.isArray(readRight)
                            ? readRight.some((r) => rights.includes(Number(r)))
                            : rights.includes(Number(readRight))
                        : false;
    
                    if (hasReadAccess) {
                        const hasRequiredRights =
                            !!requiredRights &&
                            Array.isArray(requiredRights) &&
                            requiredRights.every((r) =>
                                Array.isArray(input.rights[r])
                                    ? input.rights[r].some((val) => rights.includes(Number(val)))
                                    : rights.includes(Number(input.rights[r]))
                            );
    
                        const isComputed = input.type === COMPUTED_INPUT_TYPE;
                        if (!!input.relevance && !!value && (isComputed || value.hasOwnProperty(input.name))) {
                            let checkRelevance = this.relevance(value[input.name], input.relevance);
                            if (!checkRelevance) {
                                this.clearValidity(input.name);
                            } else {
                                switch (input.type) {
                                    case COMPUTED_INPUT_TYPE:
                                        inputs.push(
                                            <TextInput
                                                key={input.name}
                                                label={input.label[intl.locale]}
                                                value={this.computedValue(input.defaultValue)}
                                                readOnly
                                            />
                                        );
                                        break;
                                    case "number":
                                        inputs.push(
                                            <NumberInput
                                                min={0}
                                                key={input.name}
                                                label={input.label[intl.locale]}
                                                value={value[input.name]}
                                                onChange={(v) => this.updateValue(input.name, v ?? 0)}
                                                readOnly={readOnly || !hasRequiredRights}
                                                required={this.required(input.name, value[input.name], !!input.required)}
                                                error={
                                                    !readOnly &&
                                                    this.error(input.name, value[input.name], input.condition)
                                                }
                                            />
                                        );
                                        break;
                                    case "checkbox":
                                        inputs.push(
                                            <FormControlLabel
                                                key={input.name}
                                                label={input.label[intl.locale]}
                                                control={
                                                    <Checkbox
                                                        checked={value[input.name]}
                                                        onChange={(event) => this.updateValue(input.name, event.target.checked)}
                                                        name={input.name}
                                                        disabled={readOnly || !hasRequiredRights}
                                                        required={this.required(input.name, value[input.name], input.required)}
                                                        error={
                                                            !readOnly &&
                                                            this.error(input.name, value[input.name], input.condition)
                                                        }
                                                    />
                                                }
                                            />
                                        );
                                        break;
                                    case "select":
                                        const options = [
                                            ...input.optionSet.map((option) => ({
                                                value: parseInt(option.value)? parseInt(option.value) : option.value,
                                                label: option.label[intl.locale]
                                            }))
                                        ];
                                        inputs.push(
                                            <SelectInput
                                                key={input.name}
                                                label={input.label[intl.locale]}
                                                options={options}
                                                value={value[input.name]}
                                                onChange={(v) => this.updateValue(input.name, v)}
                                                readOnly={readOnly || !hasRequiredRights}
                                                required={this.required(input.name, value[input.name], input.required)}
                                                error={
                                                    !readOnly &&
                                                    this.error(input.name, value[input.name], input.condition)
                                                }
                                            />
                                        );
                                        break;
                                    case "string":
                                        inputs.push(
                                            <TextInput
                                                key={input.name}
                                                label={input.label[intl.locale]}
                                                value={value[input.name]}
                                                onChange={(v) => this.updateValue(input.name, v)}
                                                readOnly={readOnly || !hasRequiredRights}
                                                required={this.required(input.name, value[input.name], !!input.required)}
                                                error={
                                                    !readOnly &&
                                                    this.error(input.name, value[input.name], input.condition)
                                                }
                                            />
                                        );
                                    break;
                                }
                            }
                        }
                    }
                }
            });
        return inputs;
    };
    
    render() {
        return this.inputs().map((input) => (
            <Grid item xs={this.props.gridItemSize} className={this.props.gridItemStyle} key={input.key}>
                {input}
            </Grid>
        ));
    }
}

const mapStateToProps = state => ({
    linkedClassList: state.calculation.linkedClassList,
    calculationParamsList: state.calculation.calculationParamsList,
    calculationParamsListRequestLabel: state.calculation.calculationParamsListRequestLabel,
    rights: !!state.core && !!state.core.user && !!state.core.user.i_user ? state.core.user.i_user.rights : []
});

const mapDispatchToProps = dispatch => {
    return bindActionCreators({ fetchLinkedClassList, fetchCalculationParamsList }, dispatch);
};

export default connect(mapStateToProps, mapDispatchToProps)(CalculationInput);