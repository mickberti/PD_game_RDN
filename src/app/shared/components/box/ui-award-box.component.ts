import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { AwardItem, FrameItem } from "../../../core/models/game.models";
import { UIProgressbarComponent } from "../../basic/ui-progress-bar.component";
import { defaultFrame, defaultAward } from "../../../core/models/mock/fantasy/utils-data";
import { UiSpriteComponent } from "../../basic/ui-sprite.component";
import { LanguageService } from "../../../core/services/app/i18n/language.service";

@Component({
  selector: "ui-award-box",
  standalone: true,
  imports: [CommonModule, UIProgressbarComponent, UiSpriteComponent],
  template: `  <article class="reward" [ngClass]="[isLocked()]">
  
	<button
	  type="button"
	  class="r-icon sprite"
	  [class.r-icon--collectable]="isCollectable()"
	  [class.fx-golden]="isCollectable()"
	  [disabled]="!isCollectable()"
	  [attr.aria-label]="isCollectable() ? i18n.t('collect') + ' ' + rewardCoins() + ' ' + i18n.t('coins').toLowerCase() : i18n.t('rewardUnavailable')"
	  (click)="collect.emit(item)"
	>
	  <ui-sprite [frame]="item.frame ?? defaultFrame" />
	  @if (rewardCoins() > 0) {
	    <span class="r-icon-amount">{{ rewardCoins() }}</span>
	  }
	</button>
	
    <div class="r-desc">
      <div class="r-desc-title">{{ titleLabel() }}</div>
	  <div class="r-desc-subtitle">{{ subtitleLabel() }}</div>
	  @if(item.progress){
		<ui-progress-bar [progress]="item.progress" />
	  }
    </div>
  </article>`,

  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UIAwardBoxComponent {
  readonly i18n = inject(LanguageService);
  @Input() item: AwardItem = defaultAward;
  @Input() stat: "received" | "collect" | "locked"  = "collect";
  @Output() collect = new EventEmitter<AwardItem>();
  
  defaultFrame: FrameItem = defaultFrame;

  isCollectable(): boolean {
    return this.item.state === "collect";
  }

  rewardCoins(): number {
    return this.item.reward?.type === "coin" ? (this.item.reward.amount ?? 0) : 0;
  }

  titleLabel(): string {
    const type = this.item.statisticDefinition?.type;
    return type ? this.i18n.t(`awardStat.${type}`, this.item.title) : this.i18n.t(this.item.title);
  }

  subtitleLabel(): string {
    const subtitle = this.item.subtitle ?? "";
    if (this.item.source === "login-streak" && subtitle.includes("/7")) {
      return `${subtitle.split(' ')[0]} ${this.i18n.t('consecutiveLogins')}`;
    }
    if (this.item.statisticDefinition && this.item.progress) {
      return `${this.item.progress.total} ${this.titleLabel().toLocaleLowerCase(this.i18n.activeLanguage())}`;
    }
    return this.i18n.t(subtitle);
  }

  isLocked(){
	return this.item.state;
  }
}
export { UIAwardBoxComponent as UIAwardChestComponent };
