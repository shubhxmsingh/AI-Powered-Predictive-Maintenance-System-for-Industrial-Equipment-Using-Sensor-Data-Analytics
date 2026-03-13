import io
import warnings
from datetime import datetime

import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import seaborn as sns
import streamlit as st
from matplotlib import pyplot as plt
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

warnings.filterwarnings("ignore")
sns.set_palette("husl")

try:
    import shap
    SHAP_AVAILABLE = True
except Exception:
    SHAP_AVAILABLE = False


class BPPAnalysis:
    def __init__(self):
        self.df_cleaned = None
        self.target_range = (22, 23)
        self.FIXED_THRESHOLD = 800
        self.expected_effects = {}

    def clean_data_interactive(self, df_raw, clean_timestamps=True, apply_flow_cleaning=True):
        df_clean = df_raw.copy()

        if clean_timestamps and "TIMESTAMP" in df_clean.columns:
            df_clean["TIMESTAMP"] = pd.to_datetime(df_clean["TIMESTAMP"], errors="coerce")
            df_clean = df_clean.dropna(subset=["TIMESTAMP"]).copy()

        if apply_flow_cleaning:
            kpi_groups = {
                "A": [col for col in df_clean.columns if col.endswith("_A")],
                "B": [col for col in df_clean.columns if col.endswith("_B")],
                "C": [col for col in df_clean.columns if col.endswith("_C")],
            }
            for group, cols in kpi_groups.items():
                flow_col = f"FLOW_COOL_WATER_PCDC_{group}"
                if flow_col in df_clean.columns:
                    mask = df_clean[flow_col] < self.FIXED_THRESHOLD
                    df_clean.loc[mask, cols] = np.nan

        return df_clean

    def set_cleaned_data(self, df_cleaned):
        self.df_cleaned = df_cleaned
        self.expected_effects = {
            "FLOW_UPR_CONDNSTE_PCDC_A": "negative",
            "FLOW_UPR_CONDNSTE_PCDC_B": "negative",
            "FLOW_UPR_CONDNSTE_PCDC_C": "negative",
            "FLOW_LWR_CONDNSTE_PCDC_A": "negative",
            "FLOW_LWR_CONDNSTE_PCDC_B": "negative",
            "FLOW_LWR_CONDNSTE_PCDC_C": "negative",
            "FLOW_CHILLED_H20_PCDC_A": "negative",
            "FLOW_CHILLED_H20_PCDC_B": "negative",
            "FLOW_COOL_WATER_PCDC_A": "negative",
            "FLOW_COOL_WATER_PCDC_B": "negative",
            "FLOW_COOL_WATER_PCDC_C": "negative",
            "FLOW_FLUSH_LIQUOR_PCDC_A": "negative",
            "FLOW_FLUSH_LIQUOR_PCDC_B": "negative",
            "FLOW_FLUSH_LIQUOR_PCDC_C": "negative",
            "COB1_TEMP": "positive",
            "COB2_TEMP": "positive",
            "COB1_SUCTION": "unknown",
            "COB2_SUCTION": "unknown",
            "CO_GAS_INLET_PRESS_A": "positive",
            "CO_GAS_INLET_PRESS_B": "positive",
            "CO_GAS_INLET_PRESS_C": "positive",
            "DIFF_PRESS_PC_ZONE_A": "positive",
            "DIFF_PRESS_PC_ZONE_B": "positive",
            "DIFF_PRESS_PC_ZONE_C": "positive",
            "DIFF_PRESS_DC_ZONE_A": "positive",
            "DIFF_PRESS_DC_ZONE_B": "positive",
            "DIFF_PRESS_DC_ZONE_C": "positive",
            "COOLING_WTR_TEMP_INTLET_A": "positive",
            "COOLING_WTR_TEMP_OUTLET_A": "unknown",
            "COOLING_WTR_TEMP_OUTLET_B": "unknown",
            "COOLING_WTR_TEMP_OUTLET_V": "unknown",
            "CHILLED_WTR_TEMP_INLET": "positive",
            "CHILLED_WTR_TEMP_OUTLET_A": "unknown",
            "CHILLED_WTR_TEMP_OUTLET_B": "unknown",
            "CHILLED_WTR_TEMP_OUTLET_V": "unknown",
        }

    def filter_by_date_range(self, start_date, end_date):
        if self.df_cleaned is None or "TIMESTAMP" not in self.df_cleaned.columns:
            return None
        mask = (self.df_cleaned["TIMESTAMP"] >= pd.to_datetime(start_date)) & (
            self.df_cleaned["TIMESTAMP"] <= pd.to_datetime(end_date)
        )
        return self.df_cleaned.loc[mask].copy()

    def analyze_unit_individual_with_date_range(self, unit_name, target_col, start_date=None, end_date=None):
        if self.df_cleaned is None or target_col not in self.df_cleaned.columns:
            return None

        working_data = (
            self.filter_by_date_range(start_date, end_date)
            if start_date is not None and end_date is not None
            else self.df_cleaned.copy()
        )
        if working_data is None or len(working_data) == 0:
            return None

        unit_letter = target_col.split("_")[-1]
        unit_features = [
            col
            for col in working_data.columns
            if col.endswith(f"_{unit_letter}") and col not in [target_col, "TIMESTAMP"]
        ]
        common_features = [
            col
            for col in working_data.columns
            if not any(col.endswith(f"_{l}") for l in ["A", "B", "C"]) and col != "TIMESTAMP"
        ]
        all_features = unit_features + common_features
        if not all_features:
            return None

        unit_data = working_data[["TIMESTAMP", target_col] + all_features].copy()
        unit_data = unit_data.dropna(subset=[target_col]).copy()
        if len(unit_data) < 10:
            return None

        X = unit_data[all_features].copy()
        y = unit_data[target_col].copy()

        row_mask = X.notna().sum(axis=1) >= max(1, int(len(all_features) * 0.7))
        X = X.loc[row_mask].copy()
        y = y.loc[row_mask].copy()

        if len(X) < 10:
            return None

        for col in X.columns:
            if X[col].isna().any():
                X[col] = X[col].fillna(X[col].median())

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, shuffle=True
        )

        model = RandomForestRegressor(
            n_estimators=100,
            max_depth=10,
            min_samples_split=5,
            random_state=42,
            n_jobs=-1,
        )
        model.fit(X_train, y_train)

        y_pred_train = model.predict(X_train)
        y_pred_test = model.predict(X_test)

        metrics = {
            "train_r2": r2_score(y_train, y_pred_train),
            "test_r2": r2_score(y_test, y_pred_test),
            "train_rmse": np.sqrt(mean_squared_error(y_train, y_pred_train)),
            "test_rmse": np.sqrt(mean_squared_error(y_test, y_pred_test)),
            "train_mae": mean_absolute_error(y_train, y_pred_train),
            "test_mae": mean_absolute_error(y_test, y_pred_test),
            "n_samples": len(X),
            "n_features": len(all_features),
        }

        feature_importance = pd.DataFrame(
            {"feature": all_features, "importance": model.feature_importances_}
        ).sort_values("importance", ascending=False)

        test_results = pd.DataFrame(
            {
                "TIMESTAMP": unit_data.loc[X_test.index, "TIMESTAMP"],
                "Actual": y_test,
                "Predicted": y_pred_test,
            }
        ).sort_values("TIMESTAMP")

        test_results["Status"] = np.where(
            test_results["Actual"] > self.target_range[1],
            "Above Target",
            np.where(
                test_results["Actual"] < self.target_range[0],
                "Below Target",
                "Within Target",
            ),
        )

        parameter_analysis = self._analyze_parameter_variations(unit_data, target_col, all_features)
        high_temp_analysis = self._analyze_high_temperature_causes(unit_data, target_col, all_features)
        unit_performance = self._analyze_unit_performance(unit_data, target_col)

        shap_values = None
        if SHAP_AVAILABLE and len(X_test) > 0:
            try:
                explainer = shap.TreeExplainer(model)
                shap_values = explainer.shap_values(X_test)
            except Exception:
                shap_values = None

        return {
            "model": model,
            "metrics": metrics,
            "feature_importance": feature_importance,
            "target_col": target_col,
            "results_df": test_results,
            "parameter_analysis": parameter_analysis,
            "high_temp_analysis": high_temp_analysis,
            "unit_performance": unit_performance,
            "X_train": X_train,
            "X_test": X_test,
            "date_range_applied": (start_date, end_date)
            if start_date is not None and end_date is not None
            else None,
            "features": all_features,
            "shap_values": shap_values,
        }

    def _analyze_parameter_variations(self, unit_data, target_col, features):
        analysis = {}
        temp_range = np.where(
            unit_data[target_col] > self.target_range[1],
            "High (>23°C)",
            np.where(unit_data[target_col] < self.target_range[0], "Low (<22°C)", "Optimal (22-23°C)"),
        )
        temp_view = unit_data.copy()
        temp_view["Temp_Range"] = temp_range

        for feature in features:
            if feature in temp_view.columns:
                stats = (
                    temp_view.groupby("Temp_Range")[feature]
                    .agg(["mean", "std", "min", "max", "count"])
                    .round(3)
                )
                analysis[feature] = stats
        return analysis

    def _analyze_high_temperature_causes(self, unit_data, target_col, features):
        analysis = {}
        high_temp_mask = unit_data[target_col] > self.target_range[1]
        normal_temp_mask = (unit_data[target_col] >= self.target_range[0]) & (
            unit_data[target_col] <= self.target_range[1]
        )

        if high_temp_mask.sum() == 0 or normal_temp_mask.sum() == 0:
            return None

        for feature in features:
            if feature not in unit_data.columns:
                continue

            high_series = unit_data.loc[high_temp_mask, feature].dropna()
            normal_series = unit_data.loc[normal_temp_mask, feature].dropna()
            if len(high_series) == 0 or len(normal_series) == 0:
                continue

            high_stats = high_series.describe()
            normal_stats = normal_series.describe()

            correlation = unit_data[[target_col, feature]].corr().iloc[0, 1]
            if pd.isna(correlation):
                correlation = 0

            pct_change = (
                ((high_stats["mean"] - normal_stats["mean"]) / normal_stats["mean"]) * 100
                if normal_stats["mean"] != 0
                else 0
            )

            if normal_stats["std"] and normal_stats["std"] != 0:
                z_scores = (high_series - normal_stats["mean"]) / normal_stats["std"]
                abnormal_mask = z_scores.abs() > 2
                abnormal_count = int(abnormal_mask.sum())
                abnormal_percentage = (abnormal_count / len(z_scores)) * 100 if len(z_scores) > 0 else 0
                max_z_score = z_scores.abs().max() if len(z_scores) > 0 else 0
                abnormal_indices = z_scores[abnormal_mask].index
                abnormal_timestamps = (
                    unit_data.loc[abnormal_indices, "TIMESTAMP"].astype(str).tolist()
                    if "TIMESTAMP" in unit_data.columns
                    else []
                )
            else:
                abnormal_count = 0
                abnormal_percentage = 0
                max_z_score = 0
                abnormal_timestamps = []

            expected_effect = self.expected_effects.get(feature, "unknown")
            is_consistent = "N/A"
            if expected_effect != "unknown":
                observed_direction = "positive" if correlation > 0 else "negative" if correlation < 0 else "none"
                is_consistent = "Yes" if observed_direction == expected_effect else "No"

            analysis[feature] = {
                "high_temp_stats": high_stats.round(3),
                "normal_temp_stats": normal_stats.round(3),
                "correlation_with_temp": round(float(correlation), 3),
                "pct_change_high_vs_normal": round(float(pct_change), 1),
                "high_temp_count": int(high_temp_mask.sum()),
                "normal_temp_count": int(normal_temp_mask.sum()),
                "abnormal_high_temp_count": int(abnormal_count),
                "abnormal_percentage": round(float(abnormal_percentage), 1),
                "max_deviation_z_score": round(float(max_z_score), 2),
                "expected_effect": expected_effect,
                "is_consistent_with_logic": is_consistent,
                "abnormal_timestamps": abnormal_timestamps,
            }

        return analysis if analysis else None

    def _analyze_unit_performance(self, unit_data, target_col):
        total = len(unit_data)
        low = int((unit_data[target_col] < self.target_range[0]).sum())
        optimal = int(
            ((unit_data[target_col] >= self.target_range[0]) & (unit_data[target_col] <= self.target_range[1])).sum()
        )
        high = int((unit_data[target_col] > self.target_range[1]).sum())

        return {
            "total_readings": total,
            "low_temp_count": low,
            "optimal_temp_count": optimal,
            "high_temp_count": high,
            "low_temp_percentage": (low / total) * 100 if total else 0,
            "optimal_temp_percentage": (optimal / total) * 100 if total else 0,
            "high_temp_percentage": (high / total) * 100 if total else 0,
            "efficiency_score": (optimal / total) * 100 if total else 0,
        }

    def plot_time_series_with_target(self, unit_name, results):
        fig = go.Figure()
        fig.add_trace(
            go.Scatter(
                x=results["results_df"]["TIMESTAMP"],
                y=results["results_df"]["Actual"],
                mode="lines+markers",
                name="Actual",
                line=dict(color="blue"),
                marker=dict(size=4),
            )
        )
        fig.add_trace(
            go.Scatter(
                x=results["results_df"]["TIMESTAMP"],
                y=results["results_df"]["Predicted"],
                mode="lines",
                name="Predicted",
                line=dict(color="orange", dash="dash"),
            )
        )
        fig.add_hrect(
            y0=self.target_range[0],
            y1=self.target_range[1],
            fillcolor="green",
            opacity=0.2,
            line_width=0,
        )
        fig.update_layout(
            title=f"{unit_name} - Actual vs Predicted Outlet Temperature",
            xaxis_title="Time",
            yaxis_title="Outlet Gas Temp (°C)",
            height=500,
        )
        return fig

    def plot_high_temp_deviations(self, unit_name, results):
        high_temp_analysis = results.get("high_temp_analysis")
        if not high_temp_analysis:
            return None

        summary_data = []
        for feature, stats in high_temp_analysis.items():
            summary_data.append(
                {
                    "Parameter": feature,
                    "Abnormal_Percentage": stats["abnormal_percentage"],
                    "Max_Deviation_Z_Score": stats["max_deviation_z_score"],
                    "Pct_Change": stats["pct_change_high_vs_normal"],
                    "Expected_Effect": stats["expected_effect"],
                    "Consistent": stats["is_consistent_with_logic"],
                }
            )

        summary_df = pd.DataFrame(summary_data).sort_values("Abnormal_Percentage", ascending=False).head(10)
        fig = px.bar(
            summary_df,
            x="Parameter",
            y="Abnormal_Percentage",
            title=f"{unit_name} - Top Parameters with Abnormal Behavior During High Temps (>23°C)",
            labels={"Abnormal_Percentage": "Abnormal Readings (%)", "Parameter": "Parameter"},
            color="Max_Deviation_Z_Score",
            color_continuous_scale="Reds",
            hover_data=["Pct_Change", "Expected_Effect", "Consistent"],
        )
        fig.update_layout(height=500)
        return fig

    def plot_shap_summary(self, shap_values, X_test):
        if not SHAP_AVAILABLE or shap_values is None or X_test is None or len(X_test) == 0:
            return None
        plt.figure()
        shap.summary_plot(shap_values, X_test, show=False)
        buf = io.BytesIO()
        plt.savefig(buf, format="png", bbox_inches="tight")
        plt.close()
        buf.seek(0)
        return buf


def validate_input_columns(df):
    required_targets = ["CO_GAS_OUTLET_TEMP_A", "CO_GAS_OUTLET_TEMP_B", "CO_GAS_OUTLET_TEMP_C"]
    missing_targets = [col for col in required_targets if col not in df.columns]
    if missing_targets:
        return False, f"Missing target columns: {', '.join(missing_targets)}"
    if "TIMESTAMP" not in df.columns:
        return False, "Missing required TIMESTAMP column"
    return True, "OK"


def render_sidebar(analyzer):
    with st.sidebar:
        st.header("📁 Data Management")
        uploaded_file = st.file_uploader("Upload Excel File", type=["xlsx"])

        if uploaded_file and st.session_state.df_raw is None:
            try:
                df_raw = pd.read_excel(uploaded_file)
                valid, message = validate_input_columns(df_raw)
                if not valid:
                    st.error(message)
                else:
                    df_raw["TIMESTAMP"] = pd.to_datetime(df_raw["TIMESTAMP"], errors="coerce")
                    st.session_state.df_raw = df_raw
                    st.success(f"✅ Loaded {len(df_raw)} rows, {len(df_raw.columns)} columns")
            except Exception as exc:
                st.error(f"Error loading file: {exc}")

        if st.session_state.df_raw is not None:
            st.subheader("🧹 Cleaning Controls")
            clean_timestamps = st.checkbox("Clean Timestamps", value=True)
            apply_flow_cleaning = st.checkbox("Apply Flow Cleaning", value=True)
            st.info(f"💧 Flow Cleaning Threshold = {analyzer.FIXED_THRESHOLD}")

            if st.button("🧹 Apply Cleaning", type="primary"):
                with st.spinner("Cleaning data..."):
                    st.session_state.df_cleaned = analyzer.clean_data_interactive(
                        st.session_state.df_raw, clean_timestamps, apply_flow_cleaning
                    )
                    analyzer.set_cleaned_data(st.session_state.df_cleaned)
                    st.session_state.results = {}
                    st.success(f"✅ Data cleaned: {len(st.session_state.df_cleaned)} rows")

        st.header("🎯 Target Settings")
        st.info("Target Range: 22-23°C for CO Gas Outlet Temperature")

        run_clicked = False
        selected_range = (None, None)

        if st.session_state.df_cleaned is not None and len(st.session_state.df_cleaned) > 0:
            st.header("🔧 Analysis Controls")
            min_date = st.session_state.df_cleaned["TIMESTAMP"].min().date()
            max_date = st.session_state.df_cleaned["TIMESTAMP"].max().date()

            date_range = st.date_input(
                "Select analysis date range",
                value=(min_date, max_date),
                min_value=min_date,
                max_value=max_date,
            )

            if isinstance(date_range, tuple) and len(date_range) == 2:
                selected_range = date_range
            elif isinstance(date_range, list) and len(date_range) == 2:
                selected_range = (date_range[0], date_range[1])
            else:
                selected_range = (None, None)

            run_clicked = st.button("🚀 Run Complete Analysis", type="primary")

        return run_clicked, selected_range


def run_analysis(analyzer, date_range):
    targets = {
        "Unit A": "CO_GAS_OUTLET_TEMP_A",
        "Unit B": "CO_GAS_OUTLET_TEMP_B",
        "Unit C": "CO_GAS_OUTLET_TEMP_C",
    }

    start_date, end_date = date_range
    st.session_state.results = {}
    with st.spinner("Analyzing all units..."):
        for unit_name, target_col in targets.items():
            result = analyzer.analyze_unit_individual_with_date_range(
                unit_name,
                target_col,
                start_date=start_date,
                end_date=end_date,
            )
            if result:
                st.session_state.results[unit_name] = result
                st.sidebar.success(f"✅ {unit_name} analyzed")
            else:
                st.sidebar.warning(f"⚠️ Could not analyze {unit_name}")
    st.sidebar.success("✅ Analysis complete")


def render_dashboard(analyzer):
    if st.session_state.df_cleaned is None:
        st.info("👋 Please upload and clean an Excel file to begin analysis.")
        return

    df = st.session_state.df_cleaned

    st.subheader("📊 Overview")
    if st.session_state.results:
        cols = st.columns(3)
        for i, (unit_name, result) in enumerate(st.session_state.results.items()):
            with cols[i]:
                st.metric(f"{unit_name} R²", f"{result['metrics']['test_r2']:.3f}")
                st.metric(f"{unit_name} RMSE", f"{result['metrics']['test_rmse']:.2f}°C")

    if st.session_state.results:
        st.subheader("🔍 Unit Analysis")
        for unit_name, result in st.session_state.results.items():
            st.markdown(f"### {unit_name}")
            c1, c2, c3 = st.columns(3)
            c1.metric("R²", f"{result['metrics']['test_r2']:.3f}")
            c2.metric("RMSE", f"{result['metrics']['test_rmse']:.2f}°C")
            c3.metric("MAE", f"{result['metrics']['test_mae']:.2f}°C")

            fig_ts = analyzer.plot_time_series_with_target(unit_name, result)
            st.plotly_chart(fig_ts, use_container_width=True)

            top_features = result["feature_importance"].head(10)
            st.dataframe(top_features, use_container_width=True)
            fig_importance = px.bar(
                top_features,
                x="importance",
                y="feature",
                orientation="h",
                title=f"Top 10 Features - {unit_name}",
            )
            st.plotly_chart(fig_importance, use_container_width=True)

            shap_buf = analyzer.plot_shap_summary(result.get("shap_values"), result.get("X_test"))
            if shap_buf is not None:
                st.image(shap_buf)
            else:
                st.info("SHAP summary unavailable (install SHAP or insufficient data).")

            high_temp_fig = analyzer.plot_high_temp_deviations(unit_name, result)
            if high_temp_fig is not None:
                st.plotly_chart(high_temp_fig, use_container_width=True)

    st.subheader("📋 Data Summary")
    st.dataframe(df.describe(include="all"), use_container_width=True)


def render_export():
    if not st.session_state.results:
        return

    metrics_df = pd.DataFrame(
        {
            "Unit": list(st.session_state.results.keys()),
            "R2_Score": [r["metrics"]["test_r2"] for r in st.session_state.results.values()],
            "RMSE": [r["metrics"]["test_rmse"] for r in st.session_state.results.values()],
            "MAE": [r["metrics"]["test_mae"] for r in st.session_state.results.values()],
            "Samples": [r["metrics"]["n_samples"] for r in st.session_state.results.values()],
        }
    )

    excel_buffer = io.BytesIO()
    with pd.ExcelWriter(excel_buffer, engine="openpyxl") as writer:
        metrics_df.to_excel(writer, sheet_name="Performance_Metrics", index=False)
        for unit_name, result in st.session_state.results.items():
            result["feature_importance"].to_excel(writer, sheet_name=f"{unit_name}_Features", index=False)

            high_temp = result.get("high_temp_analysis")
            if high_temp:
                high_temp_df = pd.DataFrame.from_dict(high_temp, orient="index")
                keep_cols = [
                    "correlation_with_temp",
                    "pct_change_high_vs_normal",
                    "abnormal_percentage",
                    "max_deviation_z_score",
                    "high_temp_count",
                    "expected_effect",
                    "is_consistent_with_logic",
                ]
                high_temp_df[keep_cols].to_excel(writer, sheet_name=f"{unit_name}_High_Temp", index=True)

            perf = result.get("unit_performance")
            if perf:
                pd.DataFrame([perf]).to_excel(writer, sheet_name=f"{unit_name}_Performance", index=False)

    excel_buffer.seek(0)
    st.download_button(
        label="📊 Download Excel Report",
        data=excel_buffer,
        file_name=f"bpp_high_temp_analysis_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx",
        mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )


def main():
    st.set_page_config(
        page_title="BPP CO Gas Outlet Temperature Analysis",
        page_icon="🔥",
        layout="wide",
        initial_sidebar_state="expanded",
    )

    st.title("🔥 BPP CO Gas Outlet Temperature Analysis")

    if "analyzer" not in st.session_state:
        st.session_state.analyzer = BPPAnalysis()
    if "results" not in st.session_state:
        st.session_state.results = {}
    if "df_cleaned" not in st.session_state:
        st.session_state.df_cleaned = None
    if "df_raw" not in st.session_state:
        st.session_state.df_raw = None

    analyzer = st.session_state.analyzer

    run_clicked, selected_range = render_sidebar(analyzer)
    if run_clicked:
        run_analysis(analyzer, selected_range)

    render_dashboard(analyzer)
    st.subheader("💾 Export Results")
    render_export()


if __name__ == "__main__":
    main()
